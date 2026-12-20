import { shiftDay } from "../../shared/days.ts";
import { byEnd, type Held, isCurrent } from "./state.ts";

export const NOTICE_KINDS = ["end", "left"] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number];

export interface NoticeRules {
  /** how many days before the end */
  noticeDays: number;
  /** how few visits left are worth a word */
  lowVisits: number;
}

export type Wanted =
  | { kind: "end"; key: string; at: string; held: Held; end: string }
  | { kind: "left"; key: string; at: string; held: Held; left: number };

const HOUR = "10:00";

/** the first ten in the morning that is still ahead and not before `day` */
function nextMorning(day: string, now: string): string {
  const today = now.slice(0, 10);
  const earliest = `${today}T${HOUR}` > now ? today : shiftDay(today, 1);
  return `${day > earliest ? day : earliest}T${HOUR}`;
}

/** in the same club a pack that ran out is replaced by any other, a term by one picking up where it ends */
function replaces(other: Held, held: Held): boolean {
  if (other === held || !isCurrent(other)) return false;
  if (other.membership.club !== held.membership.club) return false;
  if (held.state.status === "spent") return true;
  const { end } = held.state;
  return byEnd(held, other) < 0 && (end === null || other.membership.startsOn <= shiftDay(end, 1));
}

/** a membership with a successor is no news */
export const renewed = (held: Held, all: readonly Held[]): boolean =>
  all.some((other) => replaces(other, held));

function endNotice(held: Held, rules: NoticeRules, now: string): Wanted | null {
  const { end, freeze, status } = held.state;
  // while a freeze has no last day, neither has the term
  if (end === null || status === "spent" || (freeze && freeze.until === null)) return null;
  const at = nextMorning(shiftDay(end, -rules.noticeDays), now);
  return at.slice(0, 10) > end ? null : { kind: "end", key: end, at, held, end };
}

function leftNotice(held: Held, rules: NoticeRules, now: string): Wanted | null {
  const { left, status } = held.state;
  if (left === null || left > rules.lowVisits || status === "expired") return null;
  return { kind: "left", key: String(left), at: nextMorning(now.slice(0, 10), now), held, left };
}

/** what the owner should hear about their memberships; `now` is their wall clock */
export function noticesFor(all: readonly Held[], rules: NoticeRules, now: string): Wanted[] {
  return all
    .filter((held) => !renewed(held, all))
    .flatMap((held) => [endNotice(held, rules, now), leftNotice(held, rules, now)])
    .filter((notice) => notice !== null);
}
