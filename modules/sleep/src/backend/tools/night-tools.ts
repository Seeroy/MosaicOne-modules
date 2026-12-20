import {
  callLine,
  defineTool,
  todayIn,
  type ToolDefinition,
  type ToolRunContext,
} from "@mosaic/sdk";
import { z } from "zod";
import { SleepError } from "../../domain/errors.ts";
import { Day, Id, LogSchema, NightFieldsSchema } from "../../shared/input.ts";
import { SOURCES } from "../../shared/kinds.ts";
import {
  checkNight,
  removeNight,
  restoreNight,
  saveNight,
  scoredNight,
} from "../actions/nights.ts";
import { figureRows, offerNight } from "../night-entity.ts";
import { nightFacts } from "../present.ts";
import type { Services } from "../services.ts";
import { nightName, wordsOf } from "../words.ts";
import { mergeRecord } from "../../domain/night.ts";
import { LABELS } from "./labels.ts";

const Nullable = z.number().nullable();

const Kept = z.object({
  date: Day,
  before: z
    .object({
      id: Id,
      date: Day,
      bedTime: z.string().nullable(),
      wakeTime: z.string().nullable(),
      asleepMinutes: Nullable,
      awakeMinutes: Nullable,
      awakenings: Nullable,
      deepMinutes: Nullable,
      remMinutes: Nullable,
      lightMinutes: Nullable,
      heartRateAvg: Nullable,
      heartRateMin: Nullable,
      feeling: Nullable,
      note: z.string(),
      source: z.enum(SOURCES),
      asleep: z.number(),
    })
    .nullable(),
});

const Remove = z.object({ date: Day.describe("the day of waking up") });

const named = (ctx: ToolRunContext, date: string): string =>
  nightName(date, ctx.timeZone, ctx.locale);

export function nightTools(services: Services): ToolDefinition[] {
  const today = (ctx: ToolRunContext): string => todayIn(ctx.timeZone, services.now());
  const mustNight = async (ctx: ToolRunContext, date: string) => {
    const found = await services.nights.byDate(ctx.userId, date);
    if (!found) throw new SleepError("SLEEP_NOT_FOUND", `no night written for ${date}`);
    return found;
  };

  const log = defineTool({
    name: "sleep.log",
    label: LABELS.log,
    summary: ({ input, ctx }) =>
      callLine(
        LABELS.log,
        ctx.locale,
        [
          named(ctx, input.date ?? today(ctx)),
          input.bedTime && input.wakeTime ? `${input.bedTime}-${input.wakeTime}` : null,
        ]
          .filter(Boolean)
          .join(", "),
      ),
    description:
      "Write down a night the owner tells in words: bed and wake times or the length of sleep, how rested they feel, a note. Figures add to what the night already has. For a screenshot use sleep.propose_night. Can be undone",
    kind: "write",
    reversible: true,
    input: LogSchema,
    run: async ({ input, ctx }) => {
      const date = input.date ?? today(ctx);
      const { before, night } = await saveNight(services, ctx, { ...input, date }, "chat");
      await services.memory.keep(ctx.userId, "sleep.log", input, { date, before });
      return nightFacts(await scoredNight(services, ctx.userId, night), ctx.locale);
    },
    undo: async ({ input, ctx }) => {
      const kept = await services.memory.take(ctx.userId, "sleep.log", input, Kept);
      if (kept) await restoreNight(services, ctx.userId, kept.date, kept.before);
    },
  });

  const propose = defineTool({
    name: "sleep.propose_night",
    label: LABELS.propose,
    summary: ({ input, ctx }) => callLine(LABELS.propose, ctx.locale, named(ctx, input.date)),
    description:
      "Use when the owner sends a screenshot of sleep from a watch or band app: pass every figure you can read. `date` is the day of waking up. One call per night. Writes nothing: a draft card waits for the owner. Never guess a figure; a picture of a weekly average is not a night",
    // only a draft is made, the decision to write stays with the card
    kind: "read",
    input: NightFieldsSchema,
    run: async ({ input, ctx }) => {
      // the figures are checked together with what the night already has, as saving will
      const before = await services.nights.byDate(ctx.userId, input.date);
      checkNight(mergeRecord(before, input), today(ctx));
      await offerNight(services, ctx.userId, input);
      return { draft: wordsOf(ctx.locale).draftWaiting, date: input.date };
    },
  });

  const remove = defineTool({
    name: "sleep.remove",
    label: LABELS.remove,
    summary: ({ input, ctx }) => callLine(LABELS.remove, ctx.locale, named(ctx, input.date)),
    description: "Remove a night. Cannot be undone",
    kind: "destructive",
    input: Remove,
    preview: async ({ input, ctx }) => {
      const night = await mustNight(ctx, input.date);
      return {
        kind: "properties",
        rows: [
          { label: wordsOf(ctx.locale).date, value: named(ctx, input.date) },
          ...figureRows(night, ctx.locale),
        ],
      };
    },
    run: async ({ input, ctx }) => {
      await removeNight(services, ctx.userId, (await mustNight(ctx, input.date)).id);
      return { removed: true };
    },
  });

  return [log, propose, remove];
}
