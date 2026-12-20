import { daysBetween, shiftDay } from "../../shared/days.ts";
import type { Freeze, Membership } from "./model.ts";

type Term = Pick<Membership, "startsOn" | "endsOn" | "freezes">;

/** days of a freeze that have passed or are promised; an open one grows a day at a time */
function lengthOf(freeze: Freeze, startsOn: string, today: string): number {
  const from = freeze.from < startsOn ? startsOn : freeze.from;
  return Math.max(0, daysBetween(from, freeze.until ?? today) + 1);
}

const inOrder = (freezes: readonly Freeze[]): Freeze[] =>
  freezes.toSorted((a, b) => a.from.localeCompare(b.from));

/** the last day with every freeze added on; a freeze that begins after the term adds nothing */
export function endOf({ startsOn, endsOn, freezes }: Term, today: string): string | null {
  if (endsOn === null) return null;
  return inOrder(freezes).reduce(
    (end, freeze) => (freeze.from > end ? end : shiftDay(end, lengthOf(freeze, startsOn, today))),
    endsOn,
  );
}

export const freezeOn = (freezes: readonly Freeze[], day: string): Freeze | undefined =>
  freezes.find((freeze) => freeze.from <= day && (freeze.until === null || day <= freeze.until));

/** the freeze that holds today or is still to come */
export const pendingFreeze = (freezes: readonly Freeze[], today: string): Freeze | undefined =>
  inOrder(freezes).find((freeze) => freeze.until === null || freeze.until >= today);

export const overlaps = (freezes: readonly Freeze[], next: Omit<Freeze, "id">): boolean =>
  freezes.some(
    (freeze) =>
      (next.until === null || freeze.from <= next.until) &&
      (freeze.until === null || next.from <= freeze.until),
  );
