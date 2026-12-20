import { addDays, type BriefProvider } from "@mosaic/sdk";
import { limitStates } from "../domain/limits.ts";
import { sum, within } from "../domain/tally.ts";
import { rangeOf, weekStart } from "../shared/days.ts";
import { formatMinutes } from "../shared/duration.ts";
import { readFigures } from "./load.ts";
import { rememberOwner } from "./owner.ts";
import { partsOf } from "./overview.ts";
import type { Services } from "./services.ts";
import { sliceName, wordsOf } from "./words.ts";

const TOP = 3;

/** the morning looks back at yesterday, the evening at today; nothing written down, nothing said */
export function screenBrief(services: Services): BriefProvider {
  return async (request) => {
    const { edition, date, locale } = request;
    await rememberOwner(services, request);
    const day = edition === "morning" ? addDays(date, -1) : date;
    const [{ book, tallies }, limits] = await Promise.all([
      readFigures(services, request, { from: weekStart(day), to: addDays(day, 1) }),
      services.limits.list(request.userId),
    ]);
    const words = wordsOf(locale);
    const time = (minutes: number) => formatMinutes(minutes, locale);
    const found = sum(within(tallies, rangeOf("day", day)));
    const lines: string[] = [];
    if (found.total > 0) {
      const top = partsOf(found.slices, book.categories)
        .toSorted((left, right) => right.minutes - left.minutes)
        .slice(0, TOP)
        .map((part) => `${sliceName(part.key, book.categories, locale)} ${time(part.minutes)}`);
      const when = edition === "morning" ? words.yesterday : words.today;
      lines.push(`${words.atScreen(when, time(found.total))}: ${top.join(", ")}`);
    }
    for (const state of limitStates(limits, tallies, day)) {
      // a week that is over its limit is worth saying only while figures of the day keep it fresh
      if (!state.over || found.total === 0) continue;
      const category = book.categories.find((item) => item.id === state.limit.categoryId);
      lines.push(
        words.over(category?.name ?? words.allTime, time(state.used), time(state.limit.minutes)),
      );
    }
    if (lines.length === 0) return [];
    return [
      {
        title: words.module,
        lines,
        actions: [{ label: words.open, navigate: `/m/screentime/${day}` }],
      },
    ];
  };
}
