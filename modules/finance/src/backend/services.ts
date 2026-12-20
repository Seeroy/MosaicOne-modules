import type { Kysely } from "kysely";
import type { FinanceDb } from "./db.ts";
import type { Hub } from "./hub.ts";
import { createMemory } from "./memory.ts";
import { createStores, type Stores } from "./stores/index.ts";

export interface Services extends Stores {
  ctx: Hub;
  memory: ReturnType<typeof createMemory>;
  now: () => Date;
  /** runs the writes of one action together */
  atomic<Result>(work: (stores: Stores) => Promise<Result>): Promise<Result>;
}

export function createServices(ctx: Hub, now: () => Date = () => new Date()): Services {
  const db: Kysely<FinanceDb> = ctx.db<FinanceDb>();
  return {
    ...createStores(db),
    ctx,
    memory: createMemory(ctx),
    now,
    atomic: (work) => db.transaction().execute((tx) => work(createStores(tx))),
  };
}
