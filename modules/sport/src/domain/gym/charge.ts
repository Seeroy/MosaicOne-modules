import type { UnchargedReason } from "../../shared/gym/states.ts";
import { byEnd, type Held } from "./state.ts";
import { freezeOn } from "./term.ts";

export type Charge = { held: Held; reason: null } | { held: null; reason: UnchargedReason };

function refusalOf({ membership, state }: Held, day: string): UnchargedReason | null {
  if (membership.startsOn > day) return "upcoming";
  if (state.end !== null && state.end < day) return "expired";
  if (state.left === 0) return "spent";
  return freezeOn(membership.freezes, day) ? "frozen" : null;
}

/** which refusal tells the owner the most when nothing covers the day */
const WORTH: readonly UnchargedReason[] = ["frozen", "spent", "expired", "upcoming"];

/** the membership a visit of a day is charged to: the covering one that runs out first */
export function chargeFor(memberships: readonly Held[], day: string): Charge {
  const refusals = new Set<UnchargedReason>();
  for (const held of memberships.toSorted(byEnd)) {
    const refusal = refusalOf(held, day);
    if (refusal === null) return { held, reason: null };
    refusals.add(refusal);
  }
  return { held: null, reason: WORTH.find((reason) => refusals.has(reason)) ?? "none" };
}
