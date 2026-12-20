import type { MembershipView } from "../../../shared/gym/contract.ts";
import { daysBetween, isDay } from "../../../shared/days.ts";
import { overlaps } from "../../../domain/gym/term.ts";

export interface FreezeDraft {
  from: string;
  /** empty: frozen until unfrozen */
  until: string;
}

export type FreezeProblem = "from" | "order" | "outside" | "overlap";

export function freezeProblem(
  draft: FreezeDraft,
  { startsOn, end, freezes }: MembershipView,
): FreezeProblem | null {
  if (!isDay(draft.from) || (draft.until !== "" && !isDay(draft.until))) return "from";
  if (draft.until !== "" && draft.until < draft.from) return "order";
  if (draft.from < startsOn || (end !== null && draft.from > end)) return "outside";
  return overlaps(freezes, { from: draft.from, until: draft.until || null }) ? "overlap" : null;
}

/** the days a closed freeze adds to the term */
export const addedDays = ({ from, until }: FreezeDraft): number | null =>
  isDay(from) && isDay(until) && until >= from ? daysBetween(from, until) + 1 : null;
