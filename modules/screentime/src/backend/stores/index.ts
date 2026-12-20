import type { Kysely } from "kysely";
import type { ScreenTimeDb } from "../db.ts";
import { createBookStore } from "./book-store.ts";
import { createLimitStore } from "./limit-store.ts";
import { createScreenshotStore } from "./screenshot-store.ts";
import { createUsageStore } from "./usage-store.ts";

export const createStores = (db: Kysely<ScreenTimeDb>) => ({
  book: createBookStore(db),
  usage: createUsageStore(db),
  limits: createLimitStore(db),
  screenshots: createScreenshotStore(db),
});

export type Stores = ReturnType<typeof createStores>;
