import type { OwnerContext } from "@mosaic/sdk";
import { z } from "zod";
import type { Services } from "../services.ts";

const KEY = "owner";

const Owner = z.object({ locale: z.string(), timeZone: z.string() });

/** an event names only the owner, so their language and zone are kept from the last time they wrote */
export async function rememberOwner(services: Services, who: OwnerContext): Promise<void> {
  await services.ctx.kv.set(who.userId, KEY, { locale: who.locale, timeZone: who.timeZone });
}

export async function ownerOf(services: Services, userId: string): Promise<OwnerContext | null> {
  const kept = Owner.safeParse(await services.ctx.kv.get(userId, KEY));
  return kept.success ? { userId, ...kept.data } : null;
}
