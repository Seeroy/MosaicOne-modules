import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { categoryOf } from "../domain/classify.ts";
import { compare } from "../domain/compare.ts";
import { limitStates } from "../domain/limits.ts";
import { appTotals, average, sum, within } from "../domain/tally.ts";
import { daysBetween, rangeOf, shiftDay, weekStart } from "../shared/days.ts";
import { formatChange, formatMinutes } from "../shared/duration.ts";
import { type Period, UNSORTED } from "../shared/kinds.ts";
import { readBook } from "./actions/book.ts";
import { readFigures } from "./load.ts";
import { partsOf } from "./overview.ts";
import type { Services } from "./services.ts";
import { sliceName } from "./words.ts";

const TOP = 10;
const BACK_DAYS = 45;

// what the read tools tell the model: figures counted by code, already worded

export async function periodSummary(
  services: Services,
  who: OwnerContext,
  asked: { period: Period; date?: string | undefined },
) {
  const today = todayIn(who.timeZone, services.now());
  const date = asked.date ?? today;
  const range = rangeOf(asked.period, date);
  const back = shiftDay(range.from, -BACK_DAYS);
  const wide = {
    from: back,
    to: [range.to, rangeOf("week", date).to].toSorted().at(-1) ?? range.to,
  };
  const [{ book, usage, tallies }, limits] = await Promise.all([
    readFigures(services, who, wide),
    services.limits.list(who.userId),
  ]);
  const found = sum(within(tallies, range));
  const comparison = compare(tallies, asked.period, date);
  const time = (minutes: number) => formatMinutes(minutes, who.locale);
  const name = (key: string) => sliceName(key, book.categories, who.locale);
  const passed = Math.max(
    0,
    daysBetween(range.from, [range.to, shiftDay(today, 1)].toSorted()[0] ?? range.to),
  );
  return {
    today,
    period: asked.period,
    from: range.from,
    to: shiftDay(range.to, -1),
    daysWithFigures: found.days,
    daysWithoutFigures: passed - found.days,
    total: time(found.total),
    totalMinutes: found.total,
    averagePerDay: time(average(found.total, found.days)),
    comparedWith:
      asked.period === "day" ? "the average of the seven days before" : "the period before",
    tooFewForATrend: comparison === null,
    ...(comparison && { changePerDay: formatChange(comparison.total, who.locale) }),
    categories: partsOf(found.slices, book.categories)
      .toSorted((left, right) => right.minutes - left.minutes)
      .map((part) => ({
        category: name(part.key),
        time: time(part.minutes),
        minutes: part.minutes,
        ...(comparison && {
          changePerDay: formatChange(comparison.slices.get(part.key) ?? 0, who.locale),
        }),
      })),
    apps: appTotals(
      usage.filter((item) => item.date >= range.from && item.date < range.to),
      book.rules,
    )
      .slice(0, TOP)
      .map((app) => ({
        name: app.name,
        time: time(app.minutes),
        category: name(app.categoryId ?? UNSORTED),
      })),
    limits: limitStates(limits, tallies, date).map((state) => ({
      category: state.limit.categoryId === null ? "all screen time" : name(state.limit.categoryId),
      period: state.limit.period,
      limit: time(state.limit.minutes),
      used: time(state.used),
      over: state.over,
    })),
  };
}

export async function daySummary(services: Services, who: OwnerContext, asked?: string) {
  const today = todayIn(who.timeZone, services.now());
  const date = asked ?? (await services.usage.latest(who.userId, today)) ?? today;
  const { book, days, usage } = await readFigures(services, who, rangeOf("day", date));
  return {
    today,
    date,
    devices: days.map((day) => ({
      device: day.device,
      totalMinutes: day.totalMinutes,
      items: usage
        .filter((item) => item.device === day.device)
        .map((item) => {
          const category = categoryOf(item.key, book.rules);
          return {
            name: item.name,
            kind: item.kind,
            minutes: item.minutes,
            category: category && sliceName(category, book.categories, who.locale),
          };
        }),
    })),
  };
}

export async function settingsSummary(services: Services, who: OwnerContext) {
  const [book, limits] = await Promise.all([
    readBook(services, who),
    services.limits.list(who.userId),
  ]);
  const week = weekStart(todayIn(who.timeZone, services.now()));
  return {
    weekFrom: week,
    categories: book.categories.map((category) => ({
      name: category.name,
      apps: book.rules
        .filter((rule) => rule.categoryId === category.id)
        .map((rule) => rule.pattern),
    })),
    limits: limits.map((limit) => ({
      category:
        limit.categoryId === null
          ? null
          : (book.categories.find((category) => category.id === limit.categoryId)?.name ?? null),
      period: limit.period,
      minutes: limit.minutes,
      channel: limit.channel,
      enabled: limit.enabled,
    })),
  };
}
