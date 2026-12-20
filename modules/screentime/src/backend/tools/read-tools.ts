import { callLine, defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { Day } from "../../shared/input.ts";
import { PERIODS } from "../../shared/kinds.ts";
import type { Services } from "../services.ts";
import { daySummary, periodSummary, settingsSummary } from "../summary.ts";
import { LABELS } from "./labels.ts";

export function readTools(services: Services): ToolDefinition[] {
  const summary = defineTool({
    name: "screentime.summary",
    label: LABELS.summary,
    summary: ({ input, ctx }) => callLine(LABELS.summary, ctx.locale, input.date ?? input.period),
    description:
      "Screen time of a day, a week or a month, counted by code: total, average, categories, top apps, change against before, limits. Read it for any question about how much time went into the screen, apps or categories",
    kind: "read",
    lookup: true,
    input: z.object({
      period: z.enum(PERIODS).default("week"),
      date: Day.optional().describe("any day inside the period, today when left out"),
    }),
    run: ({ input, ctx }) => periodSummary(services, ctx, input),
  });

  const day = defineTool({
    name: "screentime.day",
    label: LABELS.day,
    description:
      "Every app and site written down for one day, by device. Without a date: the latest day that has figures",
    kind: "read",
    lookup: true,
    input: z.object({ date: Day.optional() }),
    run: ({ input, ctx }) => daySummary(services, ctx, input.date),
  });

  const settings = defineTool({
    name: "screentime.categories",
    label: LABELS.settings,
    description: "The categories with the apps and sites their rules name, and the limits",
    kind: "read",
    lookup: true,
    input: z.object({}),
    run: ({ ctx }) => settingsSummary(services, ctx),
  });

  return [summary, day, settings];
}
