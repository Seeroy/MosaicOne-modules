import { z } from "zod";
import { ERROR_CODES } from "./errors.ts";
import {
  Day,
  Id,
  PlannedSessionSchema,
  ProgramDaySchema,
  SetSchema,
  WorkoutFieldsSchema,
} from "./input.ts";
import {
  EXERCISE_KINDS,
  MEASURES,
  METRICS,
  RECORD_TYPES,
  WORKOUT_KINDS,
  WORKOUT_STATUSES,
} from "./kinds.ts";
import { MAX_DESCRIPTION } from "./limits.ts";

/** What the screens send to the routes of the module and what they get back */

export const ExerciseViewSchema = z.object({
  exerciseId: Id,
  name: z.string(),
  kind: z.enum(EXERCISE_KINDS),
  sets: z.array(SetSchema),
  note: z.string(),
  /** the records this workout set for the exercise */
  records: z.array(z.enum(RECORD_TYPES)),
});
export type ExerciseView = z.output<typeof ExerciseViewSchema>;

export const WorkoutViewSchema = z.object({
  id: Id,
  date: Day,
  time: z.string().nullable(),
  /** the title of the owner, or one made of what is in the workout */
  title: z.string(),
  name: z.string(),
  kind: z.enum(WORKOUT_KINDS),
  status: z.enum(WORKOUT_STATUSES),
  minutes: z.number().nullable(),
  duration: z.number(),
  estimated: z.boolean(),
  effort: z.number().nullable(),
  avgHr: z.number().nullable(),
  maxHr: z.number().nullable(),
  note: z.string(),
  programId: Id.nullable(),
  source: z.string(),
  load: z.number(),
  tonnage: z.number(),
  /** meters */
  distance: z.number(),
  /** planned for a day that has passed */
  overdue: z.boolean(),
  exercises: z.array(ExerciseViewSchema),
});
export type WorkoutView = z.output<typeof WorkoutViewSchema>;

const totals = {
  workouts: z.number(),
  minutes: z.number(),
  tonnage: z.number(),
  distance: z.number(),
  load: z.number(),
};
export const TotalsSchema = z.object(totals);
export type TotalsView = z.output<typeof TotalsSchema>;

export const JournalSchema = z.object({
  today: Day,
  week: z.object({
    from: Day,
    days: z.array(
      z.object({
        date: Day,
        load: z.number(),
        plannedLoad: z.number(),
        workouts: z.array(WorkoutViewSchema),
      }),
    ),
    totals: TotalsSchema,
    /** the average of the four weeks before, null while there is too little to compare with */
    usual: z.object({ ...totals, weeks: z.number() }).nullable(),
  }),
  upcoming: z.array(WorkoutViewSchema),
  history: z.array(WorkoutViewSchema),
  more: z.boolean(),
  exerciseNames: z.array(z.string()),
});
export type Journal = z.output<typeof JournalSchema>;
export type JournalWeek = Journal["week"];

export const WorkoutDetailSchema = z.object({
  today: Day,
  workout: WorkoutViewSchema,
  exerciseNames: z.array(z.string()),
});

const RecordSchema = z.object({
  type: z.enum(RECORD_TYPES),
  value: z.number(),
  date: Day,
  workoutId: Id,
  set: SetSchema.nullable(),
});
export type RecordView = z.output<typeof RecordSchema>;

export const ExerciseSummarySchema = z.object({
  id: Id,
  name: z.string(),
  kind: z.enum(EXERCISE_KINDS),
  measure: z.enum(MEASURES),
  sessions: z.number(),
  last: Day,
  headline: RecordSchema.nullable(),
  /** the main metric over the latest sessions */
  spark: z.array(z.number()),
});
export type ExerciseSummary = z.output<typeof ExerciseSummarySchema>;

export const ProgressSchema = z.object({
  today: Day,
  weeks: z.array(z.object({ from: Day, ...totals })),
  exercises: z.array(ExerciseSummarySchema),
});
export type Progress = z.output<typeof ProgressSchema>;

export const ExerciseDetailSchema = z.object({
  today: Day,
  exercise: z.object({
    id: Id,
    name: z.string(),
    kind: z.enum(EXERCISE_KINDS),
    aliases: z.array(z.string()),
    measure: z.enum(MEASURES),
  }),
  series: z.array(
    z.object({
      metric: z.enum(METRICS),
      points: z.array(z.object({ date: Day, workoutId: Id, value: z.number() })),
    }),
  ),
  records: z.array(RecordSchema),
  /** newest first */
  history: z.array(z.object({ workoutId: Id, date: Day, sets: z.array(SetSchema) })),
  others: z.array(z.object({ id: Id, name: z.string() })),
});
export type ExerciseDetail = z.output<typeof ExerciseDetailSchema>;

export const ProgramViewSchema = z.object({
  id: Id,
  name: z.string(),
  note: z.string(),
  active: z.boolean(),
  days: z.array(ProgramDaySchema.required({ key: true })),
});
export type ProgramView = z.output<typeof ProgramViewSchema>;

export const ProgramsSchema = z.object({ today: Day, programs: z.array(ProgramViewSchema) });

export const ProposalSchema = z.object({
  from: Day,
  program: z.string().nullable(),
  sessions: z.array(PlannedSessionSchema),
  unplaced: z.array(z.object({ title: z.string(), reason: z.enum(["no_day", "no_time"]) })),
  load: z.object({ planned: z.number(), usual: z.number().nullable(), spike: z.boolean() }),
  /** false when the calendar could not be read, then no time is promised */
  calendarRead: z.boolean(),
});
export type Proposal = z.output<typeof ProposalSchema>;

export const DescribeBodySchema = z.object({ text: z.string().trim().min(1).max(MAX_DESCRIPTION) });

export const DescribedSchema = z.object({
  workout: WorkoutFieldsSchema,
  unparsed: z.array(z.string()),
  usedModel: z.boolean(),
});
export type Described = z.output<typeof DescribedSchema>;

export const ErrorBodySchema = z.object({ code: z.enum(ERROR_CODES) });
