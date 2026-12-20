import { z } from "zod";
import { isDay, isTime } from "./days.ts";
import { EXERCISE_KINDS, WORKOUT_KINDS, WORKOUT_STATUSES } from "./kinds.ts";
import {
  MAX_ENTRY_NOTE,
  MAX_EXERCISES,
  MAX_HEART_RATE,
  MAX_NAME,
  MAX_NOTE,
  MAX_PROGRAM_DAYS,
  MAX_SESSION_MINUTES,
  MAX_SETS,
  MIN_HEART_RATE,
  MIN_SESSION_MINUTES,
} from "./limits.ts";

/** What tools, routes, exports and drafts take: one schema for a workout wherever it comes from */

export const Id = z.uuid();
export const Day = z.string().refine(isDay, "a day as YYYY-MM-DD");
export const Time = z.string().refine(isTime, "a time as HH:mm");
export const Name = z.string().trim().min(1).max(MAX_NAME);

const SessionMinutes = z.number().int().min(MIN_SESSION_MINUTES).max(MAX_SESSION_MINUTES);
const HeartRate = z.number().int().min(MIN_HEART_RATE).max(MAX_HEART_RATE);

const measures = {
  reps: z.number().int().min(1).max(1000).optional(),
  weight: z.number().min(0).max(1000).optional().describe("kilograms"),
  distance: z.number().int().min(1).max(1_000_000).optional().describe("meters, 3 km is 3000"),
  seconds: z.number().int().min(1).max(86_400).optional().describe("18 minutes is 1080"),
  hr: HeartRate.optional().describe("heart rate of the set"),
};

const measured = (set: {
  reps?: unknown;
  weight?: unknown;
  distance?: unknown;
  seconds?: unknown;
}) => [set.reps, set.weight, set.distance, set.seconds].some((value) => value !== undefined);

const NEEDS_MEASURE = "a set names reps, weight, distance or seconds";

export const SetSchema = z.object(measures).refine(measured, NEEDS_MEASURE);
export type SetData = z.output<typeof SetSchema>;

export const SetInputSchema = z
  .object({
    ...measures,
    count: z
      .number()
      .int()
      .min(1)
      .max(50)
      .optional()
      .describe("how many identical sets, 5 for `5 sets of 5`"),
  })
  .refine(measured, NEEDS_MEASURE);
export type SetInput = z.output<typeof SetInputSchema>;

export const ExerciseInputSchema = z.object({
  name: Name.describe("in the owner's language, nominative: `Приседания`, `Бег`"),
  kind: z.enum(EXERCISE_KINDS).optional(),
  sets: z.array(SetInputSchema).max(MAX_SETS).default([]),
  note: z.string().trim().max(MAX_ENTRY_NOTE).optional(),
});
export type ExerciseInput = z.output<typeof ExerciseInputSchema>;

export const WorkoutFieldsSchema = z.object({
  date: Day.optional().describe("YYYY-MM-DD on the owner's calendar, today when left out"),
  time: Time.nullable().optional().describe("start, HH:mm"),
  title: z.string().trim().max(MAX_NAME).optional(),
  kind: z.enum(WORKOUT_KINDS).optional().describe("told from the exercises when left out"),
  status: z
    .enum(WORKOUT_STATUSES)
    .optional()
    .describe("done by default, planned for a day to come"),
  minutes: z.number().int().min(1).max(1440).nullable().optional().describe("of the whole workout"),
  effort: z.number().int().min(1).max(10).nullable().optional().describe("how hard it felt, 1-10"),
  avgHr: HeartRate.nullable().optional(),
  maxHr: HeartRate.nullable().optional(),
  note: z.string().trim().max(MAX_NOTE).optional(),
  exercises: z.array(ExerciseInputSchema).max(MAX_EXERCISES).optional(),
});
export type WorkoutFields = z.output<typeof WorkoutFieldsSchema>;

/** a session of a programme the workout takes its exercises from */
export const ProgramRefSchema = z.object({ id: Id, day: z.string().min(1).max(40) });
export type ProgramRef = z.output<typeof ProgramRefSchema>;

export const ProgramDaySchema = z.object({
  key: z.string().min(1).max(40).optional().describe("keep the key of a session that stays"),
  name: Name,
  weekday: z
    .number()
    .int()
    .min(1)
    .max(7)
    .nullable()
    .default(null)
    .describe("1 is Monday; null when the day does not matter"),
  time: Time.nullable().default(null),
  minutes: SessionMinutes.default(60),
  exercises: z.array(ExerciseInputSchema).max(MAX_EXERCISES).default([]),
});
export type ProgramDayInput = z.output<typeof ProgramDaySchema>;
export type ProgramDay = Omit<ProgramDayInput, "key"> & { key: string };

export const ProgramFieldsSchema = z.object({
  name: Name,
  note: z.string().trim().max(MAX_NOTE).default(""),
  active: z.boolean().optional().describe("the programme the week is planned from, one at a time"),
  days: z.array(ProgramDaySchema).min(1).max(MAX_PROGRAM_DAYS),
});
export type ProgramFields = z.output<typeof ProgramFieldsSchema>;

export const PlannedSessionSchema = z.object({
  date: Day,
  time: Time.nullable().default(null),
  title: Name,
  kind: z.enum(WORKOUT_KINDS),
  minutes: SessionMinutes,
  program: ProgramRefSchema.nullable().default(null),
});
export type PlannedSession = z.output<typeof PlannedSessionSchema>;
