import type { ModuleCtx, OwnerContext } from "@mosaic/sdk";
import type { Memory } from "./memory.ts";

/** After every write: open screens and widgets of the module read their data again */
export const createAnnounce =
  (ctx: Pick<ModuleCtx, "events">, memory: Memory) =>
  async (who: OwnerContext): Promise<void> => {
    await memory.noteLocale(who);
    await ctx.events.emit("work.changed", {}, { userId: who.userId });
  };

export type Announce = ReturnType<typeof createAnnounce>;
