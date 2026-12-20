import { callLine, defineTool, todayIn, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import type { Averages } from "../../domain/averages.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { Day } from "../../shared/input.ts";
import { PERIODS } from "../../shared/kinds.ts";
import { patterns, periodOf } from "../actions/insights.ts";
import { latestNight, scoredNight } from "../actions/nights.ts";
import { adviceTonight } from "../actions/tonight.ts";
import { nightFacts } from "../present.ts";
import type { Services } from "../services.ts";
import { readSettings } from "../settings.ts";
import { adviceLines, findingText, nightName, wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";

/** fewer nights than this on either side say nothing about a direction */
const FOR_A_TREND = 4;

const averagesFacts = (found: Averages | null, locale: string) =>
  found && {
    nights: found.nights,
    asleep: formatMinutes(found.asleep, locale),
    asleepMinutes: found.asleep,
    score: found.score,
    usualBedTime: found.bedTime,
    usualWakeTime: found.wakeTime,
    bedTimeSpreadMinutes: found.bedSpread,
    deepShare: found.deepShare === null ? null : Math.round(found.deepShare * 100),
    feeling: found.feeling,
  };

export function readTools(services: Services): ToolDefinition[] {
  const summary = defineTool({
    name: "sleep.summary",
    label: LABELS.summary,
    description:
      "Sleep over the last week, month or quarter counted by code: every night with its score, averages and the same period before. Read it for any question about how the owner sleeps",
    kind: "read",
    lookup: true,
    input: z.object({ period: z.enum(PERIODS).default("week") }),
    run: async ({ input, ctx }) => {
      const found = await periodOf(services, ctx, input.period);
      const settings = await readSettings(services.ctx);
      return {
        today: found.today,
        from: found.range.from,
        target: formatMinutes(settings.targetMinutes, ctx.locale),
        average: averagesFacts(found.averages, ctx.locale),
        before: averagesFacts(found.before, ctx.locale),
        tooFewForATrend:
          (found.averages?.nights ?? 0) < FOR_A_TREND || (found.before?.nights ?? 0) < FOR_A_TREND,
        // a quarter of nights would not fit into an answer
        nights: found.nights.slice(-31).map((night) => ({
          date: night.date,
          asleep: formatMinutes(night.asleep, ctx.locale),
          score: night.quality.score,
          bedTime: night.bedTime ?? undefined,
          wakeTime: night.wakeTime ?? undefined,
          feeling: night.feeling ?? undefined,
        })),
      };
    },
  });

  const night = defineTool({
    name: "sleep.night",
    label: LABELS.night,
    description:
      "One night in full: hours, phases, heart rate and the score with its parts. Without a date: the latest night written down",
    kind: "read",
    lookup: true,
    input: z.object({ date: Day.optional().describe("the day of waking up") }),
    summary: ({ input, ctx }) =>
      input.date
        ? callLine(LABELS.night, ctx.locale, nightName(input.date, ctx.timeZone, ctx.locale))
        : callLine(LABELS.night, ctx.locale, ""),
    run: async ({ input, ctx }) => {
      const today = todayIn(ctx.timeZone, services.now());
      if (input.date === undefined) {
        const latest = await latestNight(services, ctx.userId, today);
        return { today, night: latest && nightFacts(latest, ctx.locale) };
      }
      const found = await services.nights.byDate(ctx.userId, input.date);
      return {
        today,
        night: found && nightFacts(await scoredNight(services, ctx.userId, found), ctx.locale),
      };
    },
  });

  const tonight = defineTool({
    name: "sleep.tonight",
    label: LABELS.tonight,
    description:
      "When to go to bed tonight, counted by code from tomorrow's first event, the sleep target, recent nights, workouts and tasks. Read it instead of working the hour out yourself",
    kind: "read",
    lookup: true,
    input: z.object({}),
    run: async ({ ctx }) => {
      const advice = await adviceTonight(services, ctx);
      const words = wordsOf(ctx.locale);
      return {
        bedTime: advice.bedTime,
        wakeTime: advice.wakeTime,
        wakeDate: advice.wakeDate,
        why: adviceLines(advice, ctx.locale),
        notCounted: advice.unavailable.map((key) => words.outside[key]),
      };
    },
  });

  const find = defineTool({
    name: "sleep.patterns",
    label: LABELS.patterns,
    description:
      "How nights differ after workouts, late events, busy days, early mornings, weekends and late bedtimes, over 90 days, counted by code with the number of nights on each side. A coincidence, never a cause",
    kind: "read",
    lookup: true,
    input: z.object({}),
    run: async ({ ctx }) => {
      const found = await patterns(services, ctx);
      const words = wordsOf(ctx.locale);
      return {
        nights: found.nights,
        findings: found.findings.map((finding) => findingText(finding, ctx.locale)),
        notEnoughData: found.waiting.map(
          (item) => `${words.factors[item.factor]}: ${item.with} / ${item.without}`,
        ),
        notCounted: found.unavailable.map((key) => words.outside[key]),
        caveat: words.coincidence,
      };
    },
  });

  return [summary, night, tonight, find];
}
