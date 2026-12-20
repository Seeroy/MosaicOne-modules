import type { Kysely } from "kysely";
import type { SleepDb } from "../db.ts";
import { createNightStore } from "./night-store.ts";
import { createScreenshotStore } from "./screenshot-store.ts";

export const createStores = (db: Kysely<SleepDb>) => ({
  nights: createNightStore(db),
  screenshots: createScreenshotStore(db),
});

export type Stores = ReturnType<typeof createStores>;
