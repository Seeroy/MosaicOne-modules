import { type ModuleCtx, type OwnerContext, todayIn } from "@mosaic/sdk";
import { z } from "zod";
import type { EntriesStore, Entry } from "./entries-store.ts";
import { buildReport, type Report } from "./report.ts";
import { boundsOf, type Days, daysOf, type Period } from "./time.ts";

const Norm = z.coerce.number().positive().max(168).catch(0);

export interface PeriodReport {
  report: Report;
  entries: Entry[];
  /** the weekly norm in minutes for a report of a week, else null */
  normMinutes: number | null;
}

/** What was worked: the numbers behind tools, screens, the widget and the brief */
export function createSummary(ctx: Pick<ModuleCtx, "config">, entries: EntriesStore) {
  /** null when the owner set no norm */
  const weeklyMinutes = async (): Promise<number | null> => {
    const hours = Norm.parse(await ctx.config.get("weeklyHours"));
    return hours > 0 ? Math.round(hours * 60) : null;
  };

  const over = async (who: OwnerContext, days: Days, now: Date) => {
    const found = await entries.overlapping(who.userId, ...boundsOf(days, who.timeZone));
    return { entries: found, report: buildReport(found, days, who.timeZone, now) };
  };

  const period = async (
    who: OwnerContext,
    kind: Period,
    date?: string,
    now: Date = new Date(),
  ): Promise<PeriodReport> => ({
    ...(await over(who, daysOf(kind, date ?? todayIn(who.timeZone, now)), now)),
    normMinutes: kind === "week" ? await weeklyMinutes() : null,
  });

  /** The running timer, the day and its week */
  const current = async (who: OwnerContext, now: Date = new Date()) => {
    const today = todayIn(who.timeZone, now);
    const [running, week] = await Promise.all([
      entries.running(who.userId),
      period(who, "week", today, now),
    ]);
    return {
      today,
      running,
      todayMinutes: week.report.days.find((day) => day.date === today)?.minutes ?? 0,
      weekMinutes: week.report.totalMinutes,
      normMinutes: week.normMinutes,
    };
  };

  return { period, current };
}

export type Summary = ReturnType<typeof createSummary>;
export type Current = Awaited<ReturnType<Summary["current"]>>;
