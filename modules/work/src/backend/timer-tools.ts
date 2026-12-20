import { callLine, defineTool, describeWhen, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { LABELS } from "./call-words.ts";
import { presentEntry } from "./present.ts";
import type { ProjectsStore } from "./projects-store.ts";
import { Id, LocalTime, Note, ProjectName, Tags } from "./schemas.ts";
import type { Summary } from "./summary.ts";
import type { Timer } from "./timer.ts";

export function timerTools(
  timer: Timer,
  summary: Summary,
  projects: ProjectsStore,
): ToolDefinition[] {
  const status = defineTool({
    name: "work.status",
    label: LABELS.status,
    description:
      "The work timer that runs now, minutes worked today and this week, the weekly norm and the names of the projects",
    kind: "read",
    lookup: true,
    input: z.object({}),
    run: async ({ ctx }) => {
      const current = await summary.current(ctx);
      const known = await projects.list(ctx.userId);
      return {
        today: current.today,
        running: current.running && presentEntry(current.running, ctx.timeZone),
        todayMinutes: current.todayMinutes,
        weekMinutes: current.weekMinutes,
        normMinutes: current.normMinutes,
        projects: known.filter((project) => !project.archived).map((project) => project.name),
      };
    },
  });

  const start = defineTool({
    name: "work.start",
    label: LABELS.start,
    summary: ({ input, ctx }) => callLine(LABELS.start, ctx.locale, input.project ?? input.note),
    description:
      "Start the work timer now. A timer that already runs is stopped at the same minute. A new project name makes the project. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({
      project: ProjectName.optional().describe("Work project; prefer a name from work.status"),
      note: Note.optional().describe("What exactly is being done"),
      tags: Tags.optional(),
    }),
    run: async ({ input, ctx }) => presentEntry(await timer.start(ctx, input), ctx.timeZone),
    undo: async ({ input, ctx }) => ({ cancelled: await timer.undoStart(ctx, input) }),
  });

  const stop = defineTool({
    name: "work.stop",
    label: LABELS.stop,
    summary: ({ input, ctx }) =>
      callLine(
        LABELS.stop,
        ctx.locale,
        input.at === undefined ? null : describeWhen(input.at, ctx.timeZone, ctx.locale),
      ),
    description: "Stop the running work timer, now or at an earlier time. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({
      at: LocalTime.optional().describe("When the work really ended, if not now: YYYY-MM-DDTHH:mm"),
      entryId: Id.optional().describe("Leave out; buttons of notifications send it"),
    }),
    run: async ({ input, ctx }) => presentEntry(await timer.stop(ctx, input), ctx.timeZone),
    undo: async ({ input, ctx }) => ({ restored: await timer.undoStop(ctx, input) }),
  });

  return [status, start, stop];
}
