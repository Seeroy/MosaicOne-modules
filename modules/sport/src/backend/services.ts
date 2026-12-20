import { z } from "zod";
import type { SportDb } from "./db.ts";
import { createReminders } from "./gym/reminders.ts";
import type { Hub } from "./hub.ts";
import { createMemory } from "./memory.ts";
import { createStores, type Stores } from "./stores/index.ts";

/** Everything the parts of the module share; `now` is replaced in tests */
export function createServices(ctx: Hub, now: () => Date = () => new Date()) {
  const db = ctx.db<SportDb>();
  const changed = ctx.events.define("sport.changed", { version: 1, payload: z.object({}) });
  return {
    ctx,
    now,
    ...createStores(db),
    memory: createMemory(ctx),
    reminders: createReminders(ctx),
    /** several writes that stand or fall together */
    atomically: <Result>(work: (stores: Stores) => Promise<Result>): Promise<Result> =>
      db.transaction().execute((tx) => work(createStores(tx))),
    /** tells open screens and other modules that something of the owner changed */
    changed: (userId: string): Promise<void> => changed.emit({}, { userId }),
  };
}

export type Services = ReturnType<typeof createServices>;
