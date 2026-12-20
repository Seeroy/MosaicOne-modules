import {
  callLine,
  defineTool,
  describeWhen,
  todayIn,
  type ToolDefinition,
  type ToolPreview,
  type ToolRunContext,
} from "@mosaic/sdk";
import { z } from "zod";
import { rangeOf } from "../../shared/days.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { Day, DeviceSchema, ItemSchema, Minutes, Name, ReportSchema } from "../../shared/input.ts";
import { DEVICES, ITEM_KINDS, SOURCES } from "../../shared/kinds.ts";
import { MAX_ITEMS } from "../../shared/limits.ts";
import { checkReport, recordsHit, removeUsage, restoreDay, saveReports } from "../actions/usage.ts";
import { offerReport, totalOf } from "../report-entity.ts";
import type { Services } from "../services.ts";
import { deviceName, wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";

const Log = z.object({
  date: Day.optional().describe("today when left out"),
  device: DeviceSchema.optional(),
  totalMinutes: Minutes.optional().describe("the total of the whole day, when the owner says it"),
  items: z
    .array(ItemSchema)
    .max(MAX_ITEMS)
    .default([])
    .describe("apps and sites; the minutes are the whole time of the day, not an addition"),
});

const Remove = z.object({
  date: Day,
  device: DeviceSchema.optional().describe("every device of the day when left out"),
  name: Name.optional().describe("one app or site; the whole day when left out"),
});

const Kept = z.object({
  date: Day,
  device: z.enum(DEVICES),
  record: z
    .object({
      date: Day,
      device: z.enum(DEVICES),
      totalMinutes: z.number().nullable(),
      source: z.enum(SOURCES),
      items: z.array(z.object({ name: z.string(), kind: z.enum(ITEM_KINDS), minutes: z.number() })),
    })
    .nullable(),
});

export function usageTools(services: Services): ToolDefinition[] {
  const today = (ctx: ToolRunContext): string => todayIn(ctx.timeZone, services.now());

  /** with no device named, the only one of the day, so a phrase does not count a phone twice */
  const deviceOf = async (ctx: ToolRunContext, date: string) => {
    const there = await services.usage.days(ctx.userId, rangeOf("day", date));
    return there.length === 1 ? (there[0]?.device ?? "other") : "other";
  };

  const log = defineTool({
    name: "screentime.log",
    label: LABELS.log,
    summary: ({ input, ctx }) =>
      callLine(
        LABELS.log,
        ctx.locale,
        [
          describeWhen(input.date ?? today(ctx), ctx.timeZone, ctx.locale),
          input.items.map((item) => `${item.name} ${formatMinutes(item.minutes, ctx.locale)}`),
        ]
          .flat()
          .join(", "),
      ),
    description:
      "Write down screen time the owner says in words: apps or sites with minutes, and the total of the day when named. An app already written for that day gets the new figure. For a screenshot use screentime.propose_report. Can be undone",
    kind: "write",
    reversible: true,
    input: Log,
    run: async ({ input, ctx }) => {
      const date = input.date ?? today(ctx);
      const report = {
        date,
        device: input.device ?? (await deviceOf(ctx, date)),
        totalMinutes: input.totalMinutes ?? null,
        items: input.items,
      };
      const before = await saveReports(services, ctx, [report], "chat", "merge");
      await services.memory.keep(ctx.userId, "screentime.log", input, before[0]);
      return {
        date,
        device: report.device,
        apps: report.items.length,
        written: formatMinutes(totalOf(report), ctx.locale),
      };
    },
    undo: async ({ input, ctx }) => {
      const before = await services.memory.take(ctx.userId, "screentime.log", input, Kept);
      if (before) await restoreDay(services, ctx, before);
    },
  });

  const propose = defineTool({
    name: "screentime.propose_report",
    label: LABELS.propose,
    summary: ({ input, ctx }) =>
      callLine(
        LABELS.propose,
        ctx.locale,
        `${describeWhen(input.date, ctx.timeZone, ctx.locale)}, ${deviceName(input.device, ctx.locale)}`,
      ),
    description:
      "Use when the owner sends a screenshot of Screen Time (Mac, iPhone) or Digital Wellbeing (Android): pass every app and site you can read with its minutes, and the total of the day. One call per day and device. Writes nothing: a draft card waits for the owner. Never guess a figure; a picture of a weekly average is not a day",
    // only a draft is made, the decision to write stays with the card
    kind: "read",
    input: ReportSchema,
    run: async ({ input, ctx }) => {
      checkReport(input, today(ctx));
      await offerReport(services, ctx.userId, input);
      return {
        draft: wordsOf(ctx.locale).draftWaiting,
        date: input.date,
        device: input.device,
        apps: input.items.length,
        total: formatMinutes(totalOf(input), ctx.locale),
      };
    },
  });

  const removalPreview = async (
    ctx: ToolRunContext,
    input: z.output<typeof Remove>,
  ): Promise<ToolPreview> => {
    const words = wordsOf(ctx.locale);
    const hit = await recordsHit(services, ctx.userId, input);
    return {
      kind: "properties",
      rows: [
        { label: words.date, value: describeWhen(input.date, ctx.timeZone, ctx.locale) },
        {
          label: words.device,
          value: hit.map((record) => deviceName(record.device, ctx.locale)).join(", "),
        },
        { label: words.removing, value: input.name ?? words.wholeDay },
      ],
    };
  };

  const remove = defineTool({
    name: "screentime.remove",
    label: LABELS.remove,
    summary: ({ input, ctx }) =>
      callLine(
        LABELS.remove,
        ctx.locale,
        `${describeWhen(input.date, ctx.timeZone, ctx.locale)}${input.name ? `, ${input.name}` : ""}`,
      ),
    description: "Remove the screen time of a day, or of one app on that day. Cannot be undone",
    kind: "destructive",
    input: Remove,
    preview: ({ input, ctx }) => removalPreview(ctx, input),
    run: async ({ input, ctx }) => ({
      removedFrom: await removeUsage(services, ctx.userId, input),
    }),
  });

  return [log, propose, remove];
}
