import type { Hub } from "./hub.ts";

/** whether the owner lets a name or a barcode go to Open Food Facts */
export const searchAllowed = async (ctx: Pick<Hub, "config">): Promise<boolean> =>
  (await ctx.config.get("onlineSearch")) !== false;
