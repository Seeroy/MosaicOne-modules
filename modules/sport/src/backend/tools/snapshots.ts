import { z } from "zod";
import { ProgramDaySchema, SetSchema } from "../../shared/input.ts";
import { EXERCISE_KINDS, WORKOUT_KINDS, WORKOUT_STATUSES } from "../../shared/kinds.ts";

/** what "Undo" reads back from the memory of the module */

export const WorkoutSnapshot = z.object({
  date: z.string(),
  time: z.string().nullable(),
  title: z.string(),
  kind: z.enum(WORKOUT_KINDS),
  status: z.enum(WORKOUT_STATUSES),
  minutes: z.number().nullable(),
  effort: z.number().nullable(),
  avgHr: z.number().nullable(),
  maxHr: z.number().nullable(),
  note: z.string(),
  programId: z.string().nullable(),
  programDay: z.string().nullable(),
  source: z.string(),
  sourceKey: z.string().nullable(),
  entries: z.array(
    z.object({ exerciseId: z.string(), sets: z.array(SetSchema), note: z.string() }),
  ),
});

export const ProgramSnapshot = z.object({
  id: z.uuid(),
  name: z.string(),
  note: z.string(),
  active: z.boolean(),
  days: z.array(ProgramDaySchema.required({ key: true })),
});

export const ExerciseSnapshot = z.object({
  id: z.uuid(),
  name: z.string(),
  kind: z.enum(EXERCISE_KINDS),
  aliases: z.array(z.string()),
});
