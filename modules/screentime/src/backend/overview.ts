import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { compare, earlierRange } from "../domain/compare.ts";
import type { Category, Limit } from "../domain/model.ts";
import { type LimitState, limitState, limitStates } from "../domain/limits.ts";
import {
  appTotals,
  average,
  type DayTally,
  type SliceKey,
  sum,
  type Sum,
  within,
} from "../domain/tally.ts";
import { daysOf, type Range, rangeOf, shiftDay, weekStart } from "../shared/days.ts";
import type {
  ColumnView,
  LimitStateView,
  Overview,
  PartView,
  SettingsView,
  Trends,
} from "../shared/contract.ts";
import { type Period, UNLISTED, UNSORTED } from "../shared/kinds.ts";
import { TOP_APPS, TREND_WEEKS } from "../shared/limits.ts";
import { readFigures } from "./load.ts";
import type { Services } from "./services.ts";

const CHART_DAYS = 7;
const UNSORTED_DAYS = 30;
const UNSORTED_SHOWN = 20;

/** categories in their order, then the apps without one, then the rest */
export function partsOf(
  slices: ReadonlyMap<SliceKey, number>,
  categories: readonly Category[],
): PartView[] {
  return [...categories.map((category) => category.id), UNSORTED, UNLISTED].flatMap((key) => {
    const minutes = slices.get(key) ?? 0;
    return minutes > 0 ? [{ key, minutes }] : [];
  });
}

const columnOf = (from: string, found: Sum, categories: readonly Category[]): ColumnView => ({
  from,
  total: found.total,
  days: found.days,
  parts: partsOf(found.slices, categories),
});

const stateView = ({ limit, ...state }: LimitState): LimitStateView => ({
  ...limit,
  from: state.from,
  used: state.used,
  over: state.over,
});

/** the days a chart shows: a day is drawn among the six before it */
const chartRange = (period: Period, date: string): Range =>
  period === "day"
    ? { from: shiftDay(date, 1 - CHART_DAYS), to: shiftDay(date, 1) }
    : rangeOf(period, date);

const earliest = (...days: string[]): string => days.toSorted()[0] ?? "";

export async function overview(
  services: Services,
  who: OwnerContext,
  asked: { period: Period; date?: string | undefined },
): Promise<Overview> {
  const today = todayIn(who.timeZone, services.now());
  const { period } = asked;
  const date = asked.date ?? today;
  const range = rangeOf(period, date);
  const chart = chartRange(period, date);
  const all = {
    from: earliest(earlierRange(period, date).from, chart.from, weekStart(date)),
    to: [rangeOf("week", date).to, range.to].toSorted().at(-1) ?? range.to,
  };
  const [{ book, days, usage, tallies }, limits, latest] = await Promise.all([
    readFigures(services, who, all),
    services.limits.list(who.userId),
    services.usage.latest(who.userId, today),
  ]);
  const found = sum(within(tallies, range));
  const comparison = compare(tallies, period, date);
  const inRange = (item: { date: string }) => item.date >= range.from && item.date < range.to;
  const apps = appTotals(usage.filter(inRange), book.rules);
  const byDevice = new Map<(typeof days)[number]["device"], number>();
  for (const day of days.filter(inRange)) {
    const listed = usage
      .filter((item) => item.date === day.date && item.device === day.device)
      .reduce((total, item) => total + item.minutes, 0);
    byDevice.set(
      day.device,
      (byDevice.get(day.device) ?? 0) + Math.max(day.totalMinutes ?? 0, listed),
    );
  }
  return {
    today,
    period,
    date,
    from: range.from,
    to: range.to,
    total: found.total,
    days: found.days,
    average: average(found.total, found.days),
    change: comparison?.total ?? null,
    columns: daysOf(chart).map((day) =>
      columnOf(day, sum(within(tallies, rangeOf("day", day))), book.categories),
    ),
    shares: partsOf(found.slices, book.categories)
      .map((part) => ({
        ...part,
        share: found.total === 0 ? 0 : part.minutes / found.total,
        change: comparison ? (comparison.slices.get(part.key) ?? 0) : null,
      }))
      .toSorted((left, right) => right.minutes - left.minutes),
    apps: apps.slice(0, TOP_APPS),
    appCount: apps.length,
    devices: [...byDevice].map(([device, minutes]) => ({ device, minutes })),
    categories: book.categories,
    limits: limitStates(limits, tallies, date).map(stateView),
    latest,
  };
}

/** how an average day of each of the latest weeks was spent */
export async function trends(services: Services, who: OwnerContext): Promise<Trends> {
  const today = todayIn(who.timeZone, services.now());
  const starts = Array.from({ length: TREND_WEEKS }, (_, index) =>
    shiftDay(weekStart(today), 7 * (index - TREND_WEEKS + 1)),
  );
  const range = { from: starts[0] ?? today, to: shiftDay(weekStart(today), 7) };
  const { book, tallies } = await readFigures(services, who, range);
  const weeks = starts.map((from) => {
    const found = sum(within(tallies, rangeOf("week", from)));
    const slices = new Map(
      [...found.slices].map(([key, minutes]) => [key, average(minutes, found.days)]),
    );
    return columnOf(
      from,
      { total: average(found.total, found.days), days: found.days, slices },
      book.categories,
    );
  });
  const comparison = compare(tallies, "week", today);
  const whole = sum(tallies);
  const rows = partsOf(whole.slices, book.categories)
    .toSorted((left, right) => right.minutes - left.minutes)
    .map(({ key }) => {
      const points = weeks.map((week) => week.parts.find((part) => part.key === key)?.minutes ?? 0);
      return {
        key,
        points,
        latest: points.at(-1) ?? 0,
        change: comparison ? (comparison.slices.get(key) ?? 0) : null,
      };
    });
  return { today, categories: book.categories, weeks, rows };
}

const statesToday = (
  limits: readonly Limit[],
  tallies: readonly DayTally[],
  today: string,
): LimitStateView[] => limits.map((limit) => stateView(limitState(limit, tallies, today)));

export async function settingsView(services: Services, who: OwnerContext): Promise<SettingsView> {
  const today = todayIn(who.timeZone, services.now());
  const range = { from: shiftDay(today, 1 - UNSORTED_DAYS), to: shiftDay(today, 1) };
  const [{ book, usage, tallies }, limits] = await Promise.all([
    readFigures(services, who, range),
    services.limits.list(who.userId),
  ]);
  const month = sum(tallies);
  return {
    categories: book.categories.map((category) => ({
      ...category,
      minutes: month.slices.get(category.id) ?? 0,
    })),
    rules: book.rules,
    limits: statesToday(limits, tallies, today),
    unsorted: appTotals(usage, book.rules)
      .filter((app) => app.categoryId === null)
      .slice(0, UNSORTED_SHOWN),
  };
}
