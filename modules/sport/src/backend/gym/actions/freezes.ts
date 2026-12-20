import type { OwnerContext } from "@mosaic/sdk";
import type { Freeze } from "../../../domain/gym/model.ts";
import { type Held, isCurrent } from "../../../domain/gym/state.ts";
import { overlaps, pendingFreeze } from "../../../domain/gym/term.ts";
import { shiftDay } from "../../../shared/days.ts";
import type { ErrorCode } from "../../../shared/errors.ts";
import { SportError } from "../../errors.ts";
import type { FreezeInput, UnfreezeInput } from "../../../shared/gym/input.ts";
import type { Services } from "../../services.ts";
import { heldBy, mustHeld, todayOf } from "./held.ts";
import { settle } from "./notices.ts";

export interface Frozen {
  id: string;
  /** the freezes as they were */
  before: Freeze[];
}

/** the membership named, or the only one the call can be about */
async function target(
  services: Services,
  who: OwnerContext,
  id: string | undefined,
  fits: (held: Held) => boolean,
  nobody: ErrorCode,
): Promise<Held> {
  if (id) return mustHeld(services, who, id);
  const [only, ...others] = (await heldBy(services, who)).filter(fits);
  if (!only) throw new SportError(nobody, "no membership this can be done to");
  if (others.length > 0) {
    throw new SportError(
      "SPORT_WHICH_MEMBERSHIP",
      "pass id, sport.gym_status lists the memberships",
    );
  }
  return only;
}

async function write(
  services: Services,
  who: OwnerContext,
  id: string,
  freezes: readonly Freeze[],
): Promise<void> {
  await services.atomically((stores) => stores.memberships.setFreezes(who.userId, id, freezes));
  await settle(services, who);
}

export async function freeze(
  services: Services,
  who: OwnerContext,
  input: FreezeInput,
): Promise<Frozen> {
  const held = await target(services, who, input.id, isCurrent, "SPORT_NOT_FOUND");
  const { membership, state } = held;
  const next = { from: input.from ?? todayOf(services, who), until: input.until ?? null };
  if (next.until !== null && next.until < next.from) {
    throw new SportError("SPORT_BAD_TERM", "until is before from");
  }
  if (next.from < membership.startsOn || (state.end !== null && next.from > state.end)) {
    throw new SportError("SPORT_BAD_TERM", "the freeze begins outside the term of the membership");
  }
  if (overlaps(membership.freezes, next)) throw new SportError("SPORT_FREEZE_OVERLAP");
  const added = { id: crypto.randomUUID(), ...next };
  await write(services, who, membership.id, [...membership.freezes, added]);
  return { id: membership.id, before: membership.freezes };
}

/** a freeze under way ends yesterday, one that has not begun is dropped */
export async function unfreeze(
  services: Services,
  who: OwnerContext,
  input: UnfreezeInput,
): Promise<Frozen> {
  const today = todayOf(services, who);
  const held = await target(
    services,
    who,
    input.id,
    ({ state }) => state.freeze !== null,
    "SPORT_NOT_FROZEN",
  );
  const { membership } = held;
  const pending = pendingFreeze(membership.freezes, today);
  if (!pending) throw new SportError("SPORT_NOT_FROZEN");
  const rest = membership.freezes.filter((item) => item.id !== pending.id);
  const ended = pending.from < today ? [{ ...pending, until: shiftDay(today, -1) }] : [];
  await write(services, who, membership.id, [...rest, ...ended]);
  return { id: membership.id, before: membership.freezes };
}

export const undoFreeze = (services: Services, who: OwnerContext, done: Frozen): Promise<void> =>
  write(services, who, done.id, done.before);
