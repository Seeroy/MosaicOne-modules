import { z } from "zod";
import { MEMBERSHIP_KINDS } from "../../../shared/gym/states.ts";

/** what "Undo" of the gym reads back from the memory of the module */

const VisitSnapshot = z.object({
  id: z.uuid(),
  date: z.string(),
  ordinal: z.number(),
  time: z.string().nullable(),
  membershipId: z.string().nullable(),
  workoutId: z.string().nullable(),
  ownsWorkout: z.boolean(),
  note: z.string(),
});

export const MarkedSnapshot = z.object({
  visitId: z.uuid(),
  before: VisitSnapshot.nullable(),
  addedWorkoutId: z.uuid().nullable(),
});

export const SavedSnapshot = z.object({
  id: z.uuid(),
  before: z
    .object({
      club: z.string(),
      kind: z.enum(MEMBERSHIP_KINDS),
      visitsTotal: z.number().nullable(),
      usedBefore: z.number(),
      startsOn: z.string(),
      endsOn: z.string().nullable(),
      note: z.string(),
    })
    .nullable(),
});

export const FrozenSnapshot = z.object({
  id: z.uuid(),
  before: z.array(z.object({ id: z.uuid(), from: z.string(), until: z.string().nullable() })),
});
