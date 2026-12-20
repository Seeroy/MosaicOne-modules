import type { OwnerContext } from "@mosaic/sdk";
import { z } from "zod";
import { CHANGED } from "../module.ts";
import type { Services } from "../services.ts";
import { watchBudgets } from "./budgets.ts";

const OWNER = "owner";
const Owner = z.object({ locale: z.string(), timeZone: z.string() });

/** kept for work that starts from an event, which brings neither the language nor the zone */
export async function rememberOwner(services: Services, who: OwnerContext): Promise<void> {
  await services.ctx.kv.set(who.userId, OWNER, { locale: who.locale, timeZone: who.timeZone });
}

async function watch(services: Services, who: OwnerContext): Promise<void> {
  try {
    await watchBudgets(services, who);
  } catch (error: unknown) {
    // the write is done, a warning that failed is tried again by the next one
    services.ctx.logger.warn("the budgets were not checked", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/** after every write: the screens hear of it and the budgets are looked at */
export async function changed(services: Services, who: OwnerContext, id: string): Promise<void> {
  await rememberOwner(services, who);
  await services.ctx.events.emit(CHANGED, { id }, { userId: who.userId });
  await watch(services, who);
}

/** a saved receipt draft is committed where nothing can be sent, its event brings the check */
export async function afterEvent(services: Services, userId: string): Promise<void> {
  const owner = Owner.safeParse(await services.ctx.kv.get(userId, OWNER));
  if (owner.success) await watch(services, { userId, ...owner.data });
}
