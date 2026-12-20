import { daysBetween } from "../../shared/days.ts";
import type { MembershipStatus } from "../../shared/gym/states.ts";
import type { Freeze, Membership } from "./model.ts";
import { endOf, freezeOn, pendingFreeze } from "./term.ts";

export interface MembershipState {
  status: MembershipStatus;
  /** the last day with freezes added, null for a pack without a term */
  end: string | null;
  /** days of the term still to use, today included */
  daysLeft: number | null;
  /** every day of the term, freezes included */
  days: number | null;
  used: number;
  /** null for unlimited */
  left: number | null;
  /** the freeze that holds today or comes next */
  freeze: Freeze | null;
}

function statusOf(
  membership: Membership,
  end: string | null,
  left: number | null,
  today: string,
): MembershipStatus {
  if (end !== null && end < today) return "expired";
  if (left === 0) return "spent";
  if (freezeOn(membership.freezes, today)) return "frozen";
  return membership.startsOn > today ? "upcoming" : "active";
}

/** where a membership stands today; `charged` counts the visits the hub put on it */
export function stateOf(membership: Membership, charged: number, today: string): MembershipState {
  const end = endOf(membership, today);
  const used = membership.usedBefore + charged;
  const left = membership.visitsTotal === null ? null : Math.max(0, membership.visitsTotal - used);
  const from = membership.startsOn > today ? membership.startsOn : today;
  return {
    status: statusOf(membership, end, left, today),
    end,
    daysLeft: end === null ? null : Math.max(0, daysBetween(from, end) + 1),
    days: end === null ? null : daysBetween(membership.startsOn, end) + 1,
    used,
    left,
    freeze: pendingFreeze(membership.freezes, today) ?? null,
  };
}

export interface Held {
  membership: Membership;
  state: MembershipState;
}

export const isCurrent = ({ state }: Held): boolean =>
  state.status !== "expired" && state.status !== "spent";

const LAST_DAY = "9999-12-31";

/** the one that runs out first stands first */
export const byEnd = (a: Held, b: Held): number =>
  (a.state.end ?? LAST_DAY).localeCompare(b.state.end ?? LAST_DAY) ||
  a.membership.startsOn.localeCompare(b.membership.startsOn);
