import { daysBetween } from "../shared/days.ts";
import type { PolicyState } from "../shared/kinds.ts";

/** how long before its end a cover asks to be renewed */
export const RENEWAL_DAYS = 30;

export interface Cover {
  startsOn: string;
  endsOn: string;
}

export function coverState({ startsOn, endsOn }: Cover, today: string) {
  const daysLeft = daysBetween(today, endsOn);
  const length = daysBetween(startsOn, endsOn) + 1;
  const passed = Math.max(0, Math.min(1, daysBetween(startsOn, today) / length));
  const state: PolicyState =
    today < startsOn
      ? "future"
      : daysLeft < 0
        ? "expired"
        : daysLeft <= RENEWAL_DAYS
          ? "soon"
          : "active";
  return { state, daysLeft, passed };
}

/** the cover in force today, else the one that runs the longest; `covers` come with the latest end first */
export const shownCover = <Item extends Cover>(
  covers: readonly Item[],
  today: string,
): Item | null =>
  covers.find((item) => item.startsOn <= today && item.endsOn >= today) ?? covers[0] ?? null;
