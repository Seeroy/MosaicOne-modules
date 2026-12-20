import { callLine, defineTool, describeWhen, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { LABELS } from "./call-words.ts";
import type { Entry } from "./entries-store.ts";
import { formatDuration } from "../duration.ts";
import { presentEntry } from "./present.ts";
import type { Records } from "./records.ts";
import { Day, Id, LocalTime, Note, PeriodName, ProjectName, Tags } from "./schemas.ts";
import type { Summary } from "./summary.ts";
import { sameName } from "./projects-store.ts";
import { titleOf, words } from "./words.ts";

// a tool answer is cut at 12k characters
const MAX_LISTED = 40;

const named = (entry: Entry, locale: string): string => titleOf(entry, words(locale).noProject);

export function entryTools(records: Records, summary: Summary): ToolDefinition[] {
  const entries = defineTool({
    name: "work.entries",
    label: LABELS.entries,
    description:
      "Work entries of a day, a week or a month, newest first, with the ids that work.update and work.remove take",
    kind: "read",
    lookup: true,
    input: z.object({
      period: PeriodName.default("week"),
      date: Day.optional().describe("Any day of the period; today when left out"),
      project: ProjectName.optional(),
      tag: z.string().trim().min(1).max(40).optional(),
    }),
    run: async ({ input, ctx }) => {
      const found = (await summary.period(ctx, input.period, input.date)).entries.filter(
        (entry) =>
          (input.project === undefined || sameName(entry.project ?? "", input.project)) &&
          (input.tag === undefined || entry.tags.some((tag) => sameName(tag, input.tag ?? ""))),
      );
      return {
        total: found.length,
        entries: found
          .toReversed()
          .slice(0, MAX_LISTED)
          .map((entry) => presentEntry(entry, ctx.timeZone)),
      };
    },
  });

  const add = defineTool({
    name: "work.add",
    label: LABELS.add,
    summary: ({ input, ctx }) =>
      callLine(
        LABELS.add,
        ctx.locale,
        `${describeWhen(input.start, ctx.timeZone, ctx.locale)} - ${input.end.slice(11)}`,
      ),
    description: "Write down work that is already over, with its start and end. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({
      start: LocalTime.describe("YYYY-MM-DDTHH:mm on the owner's clock"),
      end: LocalTime.describe("YYYY-MM-DDTHH:mm, after the start, not later than now"),
      project: ProjectName.optional(),
      note: Note.optional(),
      tags: Tags.optional(),
    }),
    run: async ({ input, ctx }) => presentEntry(await records.add(ctx, input), ctx.timeZone),
    undo: async ({ input, ctx }) => ({ removed: await records.undoAdd(ctx, input) }),
  });

  const update = defineTool({
    name: "work.update",
    label: LABELS.update,
    summary: async ({ input, ctx }) =>
      callLine(
        LABELS.update,
        ctx.locale,
        named(await records.must(ctx.userId, input.id), ctx.locale),
      ),
    description:
      "Change a work entry, also a past one: its start, end, project, note or tags. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({
      id: Id.describe("Id from work.entries or work.status"),
      start: LocalTime.optional(),
      end: LocalTime.optional().describe("Giving the end of the running entry stops it"),
      project: ProjectName.nullable().optional().describe("null takes the project off"),
      note: Note.optional(),
      tags: Tags.optional(),
    }),
    run: async ({ input, ctx }) => presentEntry(await records.update(ctx, input), ctx.timeZone),
    undo: async ({ input, ctx }) => ({ restored: await records.undoUpdate(ctx, input) }),
  });

  const remove = defineTool({
    name: "work.remove",
    label: LABELS.remove,
    summary: async ({ input, ctx }) =>
      callLine(
        LABELS.remove,
        ctx.locale,
        named(await records.must(ctx.userId, input.id), ctx.locale),
      ),
    description: "Delete a work entry for good",
    kind: "destructive",
    input: z.object({ id: Id }),
    preview: async ({ input, ctx }) => {
      const entry = await records.must(ctx.userId, input.id);
      const { start, minutes } = presentEntry(entry, ctx.timeZone);
      const when = `${describeWhen(start, ctx.timeZone, ctx.locale)}, ${formatDuration(minutes, ctx.locale)}`;
      return { kind: "summary", text: words(ctx.locale).remove(named(entry, ctx.locale), when) };
    },
    run: async ({ input, ctx }) => ({ removed: await records.remove(ctx, input.id) }),
  });

  const countFocus = defineTool({
    name: "work.count_focus",
    label: LABELS.countFocus,
    summary: ({ input, ctx }) =>
      callLine(LABELS.countFocus, ctx.locale, formatDuration(input.minutes, ctx.locale)),
    description:
      "Count a finished focus session as working time. Sent by the button of the notification about the session; use work.add for anything else. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({
      sessionId: Id,
      endedAt: z.iso.datetime(),
      minutes: z.number().int().min(1).max(480),
    }),
    run: async ({ input, ctx }) => presentEntry(await records.countFocus(ctx, input), ctx.timeZone),
    undo: async ({ input, ctx }) => ({ removed: await records.undoFocus(ctx, input.sessionId) }),
  });

  return [entries, add, update, remove, countFocus];
}
