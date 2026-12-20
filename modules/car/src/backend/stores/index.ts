import type { Kysely } from "kysely";
import type { CarDb } from "../db.ts";
import { createCarStore } from "./car-store.ts";
import { createDriverStore } from "./driver-store.ts";
import { createEntryStore } from "./entry-store.ts";
import { createFileStore } from "./file-store.ts";
import { createPayoutStore } from "./payout-store.ts";
import { createPolicyStore } from "./policy-store.ts";
import { createReminderStore } from "./reminder-store.ts";
import { createScheduleStore } from "./schedule-store.ts";
import { createTireStore } from "./tire-store.ts";

export const createStores = (db: Kysely<CarDb>) => ({
  cars: createCarStore(db),
  entries: createEntryStore(db),
  files: createFileStore(db),
  tires: createTireStore(db),
  reminders: createReminderStore(db),
  schedule: createScheduleStore(db),
  policies: createPolicyStore(db),
  drivers: createDriverStore(db),
  payouts: createPayoutStore(db),
});

export type Stores = ReturnType<typeof createStores>;
