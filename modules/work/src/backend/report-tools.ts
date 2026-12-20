import { callLine, defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { LABELS } from "./call-words.ts";
import type { ProjectChanges } from "./project-changes.ts";
import { Day, PeriodName, ProjectName } from "./schemas.ts";
import type { Summary } from "./summary.ts";

export function reportTools(summary: Summary, changes: ProjectChanges): ToolDefinition[] {
  const report = defineTool({
    name: "work.report",
    label: LABELS.report,
    description:
      "Minutes worked over a day, a week (from Monday) or a month: in total, by day and by project; a week also names the norm",
    kind: "read",
    lookup: true,
    input: z.object({
      period: PeriodName.default("week"),
      date: Day.optional().describe("Any day of the period; today when left out"),
    }),
    run: async ({ input, ctx }) => {
      const found = await summary.period(ctx, input.period, input.date);
      return { ...found.report, normMinutes: found.normMinutes };
    },
  });

  const project = defineTool({
    name: "work.update_project",
    label: LABELS.project,
    summary: ({ input, ctx }) => callLine(LABELS.project, ctx.locale, input.project),
    description:
      "Rename a work project, or archive it so it is no longer offered (archived=false brings it back). Its entries stay. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({
      project: ProjectName.describe("The present name"),
      name: ProjectName.optional().describe("The new name"),
      archived: z.boolean().optional(),
    }),
    run: ({ input, ctx }) => changes.change(ctx, input),
    undo: async ({ input, ctx }) => ({ restored: await changes.undo(ctx, input) }),
  });

  return [report, project];
}
