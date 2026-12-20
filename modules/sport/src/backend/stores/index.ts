import type { Kysely } from "kysely";
import type { SportDb } from "../db.ts";
import { createExerciseStore } from "./exercise-store.ts";
import { createMembershipStore } from "./membership-store.ts";
import { createNoticeStore } from "./notice-store.ts";
import { createProgramStore } from "./program-store.ts";
import { createVisitStore } from "./visit-store.ts";
import { createWorkoutStore } from "./workout-store.ts";

/** the stores over a connection or a transaction of it */
export const createStores = (db: Kysely<SportDb>) => ({
  exercises: createExerciseStore(db),
  workouts: createWorkoutStore(db),
  programs: createProgramStore(db),
  memberships: createMembershipStore(db),
  visits: createVisitStore(db),
  notices: createNoticeStore(db),
});

export type Stores = ReturnType<typeof createStores>;
