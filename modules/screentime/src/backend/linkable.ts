import type { LinkableKind, LinkableRecord, OwnerContext } from "@mosaic/sdk";
import type { DayTally } from "../domain/tally.ts";
import { formatMinutes } from "../shared/duration.ts";
import { isDay, type Range, shiftDay } from "../shared/days.ts";
import { readFigures } from "./load.ts";
import type { Services } from "./services.ts";
import { dayMonth, wordsOf } from "./words.ts";

/** every day there can be figures of */
const EVER: Range = { from: "0000-01-01", to: "9999-12-31" };

const longDay = (date: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));

const titleOf = (date: string, locale: string): string =>
  `${wordsOf(locale).module}, ${longDay(date, locale)}`;

const recordOf = (day: DayTally, locale: string): LinkableRecord => ({
  id: day.date,
  title: titleOf(day.date, locale),
  subtitle: wordsOf(locale).screen(formatMinutes(day.total, locale)),
});

/** The days of figures the owner may link to records of any module; the id of one is its date */
export function linkableDays(services: Services): LinkableKind {
  /** the days asked for, oldest first */
  const recordsOf = async (
    who: OwnerContext,
    dates: readonly string[],
  ): Promise<LinkableRecord[]> => {
    const sorted = dates.toSorted();
    const first = sorted[0];
    const last = sorted.at(-1);
    if (first === undefined || last === undefined) return [];
    const { tallies } = await readFigures(services, who, { from: first, to: shiftDay(last, 1) });
    return tallies
      .filter((day) => dates.includes(day.date))
      .map((day) => recordOf(day, who.locale));
  };
  return {
    entity: "day",
    title: { ru: "День экранного времени", en: "Day of screen time" },
    icon: "sun",
    resolve: ({ ids, ...who }) => recordsOf(who, ids.filter(isDay)),
    // the newest first, found by the words of a date or the date itself
    search: async ({ query, limit, ...who }) => {
      const words = query.toLocaleLowerCase().split(/\s+/);
      const days = await services.usage.days(who.userId, EVER);
      const dates = [...new Set(days.map((day) => day.date))].toReversed().filter((date) => {
        const text = `${titleOf(date, who.locale)} ${date} ${dayMonth(date)}`.toLocaleLowerCase();
        return words.every((word) => text.includes(word));
      });
      // the apps are read only for the few days that are shown
      return (await recordsOf(who, dates.slice(0, limit))).toReversed();
    },
  };
}
