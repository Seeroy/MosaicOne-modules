import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { type Averages, averagesOf } from "../../domain/averages.ts";
import { findPatterns, type Patterns } from "../../domain/patterns.ts";
import type { ScoredNight } from "../../domain/score.ts";
import { mean, present, rounded } from "../../domain/stats.ts";
import { daysOf, lastDays, type Range, shiftDay } from "../../shared/days.ts";
import type { ColumnView, Overview, Trends } from "../../shared/contract.ts";
import { type Period, PERIOD_DAYS } from "../../shared/kinds.ts";
import { PATTERN_DAYS } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import { readSettings } from "../settings.ts";
import { busyEvents } from "../sources/calendar.ts";
import { trainingDays } from "../sources/sport.ts";
import { latestNight, scoredNights } from "./nights.ts";

const WEEK = 7;
const RECENT = 14;

export interface Compared {
  today: string;
  range: Range;
  nights: ScoredNight[];
  averages: Averages | null;
  /** the same length of time right before */
  before: Averages | null;
}

export async function periodOf(
  services: Services,
  who: OwnerContext,
  period: Period,
): Promise<Compared> {
  const today = todayIn(who.timeZone, services.now());
  const days = PERIOD_DAYS[period];
  const range = lastDays(today, days);
  const earlier = lastDays(shiftDay(range.from, -1), days);
  const found = await scoredNights(services, who.userId, { from: earlier.from, to: range.to });
  const nights = found.filter((night) => night.date >= range.from);
  return {
    today,
    range,
    nights,
    averages: averagesOf(nights),
    before: averagesOf(found.filter((night) => night.date < range.from)),
  };
}

export async function overview(services: Services, who: OwnerContext): Promise<Overview> {
  const [week, settings] = await Promise.all([
    periodOf(services, who, "week"),
    readSettings(services.ctx),
  ]);
  const { today } = week;
  const [latest, recent] = await Promise.all([
    latestNight(services, who.userId, today),
    scoredNights(services, who.userId, lastDays(today, RECENT * 2)),
  ]);
  return {
    today,
    target: settings.targetMinutes,
    latest,
    week: week.nights,
    recent: recent.toReversed().slice(0, RECENT),
    averages: week.averages,
    before: week.before,
  };
}

function columnOf(from: string, nights: readonly ScoredNight[]): ColumnView {
  const of = (pick: (night: ScoredNight) => number | null): number | null =>
    rounded(mean(present(nights.map(pick))));
  return {
    from,
    nights: nights.length,
    asleep: of((night) => night.asleep),
    score: of((night) => night.quality.score),
    deep: of((night) => night.deepMinutes),
    rem: of((night) => night.remMinutes),
    light: of((night) => night.lightMinutes),
  };
}

export async function trends(
  services: Services,
  who: OwnerContext,
  period: Period,
): Promise<Trends> {
  const [found, settings] = await Promise.all([
    periodOf(services, who, period),
    readSettings(services.ctx),
  ]);
  const weekly = period === "quarter";
  const days = daysOf(found.range);
  const step = weekly ? WEEK : 1;
  // weeks are counted back from today, so the last column is always a whole one
  const starts = days.filter((_, index) => (days.length - index) % step === 0);
  return {
    today: found.today,
    target: settings.targetMinutes,
    weekly,
    columns: starts.map((from) =>
      columnOf(
        from,
        found.nights.filter((night) => night.date >= from && night.date < shiftDay(from, step)),
      ),
    ),
    averages: found.averages,
    before: found.before,
  };
}

export async function patterns(
  services: Services,
  who: OwnerContext,
): Promise<Patterns & { nights: number }> {
  const today = todayIn(who.timeZone, services.now());
  const nights = await scoredNights(services, who.userId, lastDays(today, PATTERN_DAYS));
  const first = nights[0];
  if (!first) return { nights: 0, findings: [], waiting: [], unavailable: [] };
  // only the days the nights stand on are asked about
  const span = { from: shiftDay(first.date, -1), to: shiftDay(today, 1) };
  const [training, events] = await Promise.all([
    trainingDays(services, who.userId, span),
    busyEvents(services, who, span),
  ]);
  return { nights: nights.length, ...findPatterns(nights, { training, events }) };
}
