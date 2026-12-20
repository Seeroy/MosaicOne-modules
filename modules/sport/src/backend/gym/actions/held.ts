import { type OwnerContext, todayIn } from "@mosaic/sdk";
import type { Visit } from "../../../domain/gym/model.ts";
import { type Held, stateOf } from "../../../domain/gym/state.ts";
import { SportError } from "../../errors.ts";
import type { Services } from "../../services.ts";

export const todayOf = (services: Services, who: Pick<OwnerContext, "timeZone">): string =>
  todayIn(who.timeZone, services.now());

/** every membership with where it stands today, the newest start first; `without` is not counted */
export async function heldBy(
  services: Services,
  who: Pick<OwnerContext, "userId" | "timeZone">,
  without?: Visit,
): Promise<Held[]> {
  const today = todayOf(services, who);
  const [memberships, charged] = await Promise.all([
    services.memberships.list(who.userId),
    services.visits.charged(who.userId),
  ]);
  return memberships.map((membership) => {
    const own = without?.membershipId === membership.id ? 1 : 0;
    const visits = (charged.get(membership.id) ?? 0) - own;
    return { membership, state: stateOf(membership, visits, today) };
  });
}

export async function mustHeld(
  services: Services,
  who: Pick<OwnerContext, "userId" | "timeZone">,
  id: string,
): Promise<Held> {
  const found = (await heldBy(services, who)).find((held) => held.membership.id === id);
  if (!found)
    throw new SportError("SPORT_NOT_FOUND", "no such membership, sport.gym_status lists them");
  return found;
}
