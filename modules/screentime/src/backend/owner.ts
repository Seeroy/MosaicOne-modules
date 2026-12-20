import type { OwnerContext } from "@mosaic/sdk";
import { z } from "zod";
import type { Services } from "./services.ts";

const KEY = "owner";

const Seen = z.object({ locale: z.string(), timeZone: z.string() });

export const rememberOwner = (services: Services, who: OwnerContext): Promise<void> =>
  services.ctx.kv.set(who.userId, KEY, { locale: who.locale, timeZone: who.timeZone });

/** the owner as last seen, for a handler of an event, which names only the id */
export async function seenOwner(services: Services, userId: string): Promise<OwnerContext> {
  const seen = Seen.safeParse(await services.ctx.kv.get(userId, KEY));
  return { userId, ...(seen.success ? seen.data : { locale: "ru", timeZone: "UTC" }) };
}
