import { z } from "zod";
import { Day, Id } from "../shared/input.ts";
import type { SleepDb } from "./db.ts";
import type { Hub } from "./hub.ts";
import { createMemory } from "./memory.ts";
import { createStores, type Stores } from "./stores/index.ts";

const CHANGED = "sleep.changed";
export const NIGHT_SAVED = "sleep.night_saved";
export const SCREENSHOT_QUEUED = "sleep.screenshot_queued";

export const QueuedSchema = z.object({ id: Id, today: Day });

/** Everything the parts of the module share; `now` is replaced in tests */
export function createServices(ctx: Hub, now: () => Date = () => new Date()) {
  const db = ctx.db<SleepDb>();
  const changed = ctx.events.define(CHANGED, { version: 1, payload: z.object({}) });
  const queued = ctx.events.define(SCREENSHOT_QUEUED, { version: 1, payload: QueuedSchema });
  return {
    ctx,
    now,
    ...createStores(db),
    memory: createMemory(ctx),
    /** several writes that stand or fall together */
    atomically: <Result>(work: (stores: Stores) => Promise<Result>): Promise<Result> =>
      db.transaction().execute((tx) => work(createStores(tx))),
    /** tells open screens that something of the owner changed */
    changed: (userId: string): Promise<void> => changed.emit({}, { userId }),
    queueReading: (userId: string, payload: z.input<typeof QueuedSchema>): Promise<void> =>
      queued.emit(payload, { userId }),
  };
}

export type Services = ReturnType<typeof createServices>;
