import { z } from "zod";
import { Day, Id } from "../input.ts";
import { VisitWorkoutSchema } from "./input.ts";
import { MEMBERSHIP_KINDS, MEMBERSHIP_STATUSES, UNCHARGED_REASONS } from "./states.ts";

/** What the screens of the gym get back from the routes of the module */

const FreezeSchema = z.object({ id: z.string(), from: Day, until: Day.nullable() });

export const MembershipViewSchema = z.object({
  id: Id,
  club: z.string(),
  kind: z.enum(MEMBERSHIP_KINDS),
  visitsTotal: z.number().nullable(),
  usedBefore: z.number(),
  startsOn: Day,
  /** as bought, freezes not added */
  endsOn: Day.nullable(),
  note: z.string(),
  freezes: z.array(FreezeSchema),
  status: z.enum(MEMBERSHIP_STATUSES),
  end: Day.nullable(),
  daysLeft: z.number().nullable(),
  days: z.number().nullable(),
  used: z.number(),
  left: z.number().nullable(),
  freeze: FreezeSchema.nullable(),
});
export type MembershipView = z.output<typeof MembershipViewSchema>;

export const WorkoutBriefSchema = z.object({
  id: Id,
  title: z.string(),
  minutes: z.number(),
  /** one line for each exercise */
  exercises: z.array(z.string()),
});
export type WorkoutBrief = z.output<typeof WorkoutBriefSchema>;

export const VisitViewSchema = z.object({
  id: Id,
  date: Day,
  time: z.string().nullable(),
  membershipId: Id.nullable(),
  club: z.string().nullable(),
  workoutId: Id.nullable(),
  workoutTitle: z.string(),
  /** written together with the visit, so it is deleted with it */
  workoutOwned: z.boolean(),
  workout: WorkoutBriefSchema.nullable(),
  note: z.string(),
});
export type VisitView = z.output<typeof VisitViewSchema>;

const MarkableDaySchema = z.object({
  date: Day,
  visits: z.array(VisitViewSchema),
  /** where a visit of this day would go */
  charge: z.object({
    club: z.string().nullable(),
    /** visits left after it, null for unlimited or no membership */
    left: z.number().nullable(),
    reason: z.enum(UNCHARGED_REASONS).nullable(),
  }),
});
export type MarkableDay = z.output<typeof MarkableDaySchema>;

export const OverviewSchema = z.object({
  today: Day,
  current: z.array(MembershipViewSchema),
  past: z.array(MembershipViewSchema),
  /** today first, then the days a visit may still be marked on */
  days: z.array(MarkableDaySchema),
  history: z.array(VisitViewSchema),
  more: z.boolean(),
  counts: z.object({ week: z.number(), month: z.number() }),
  noticeDays: z.number(),
  lowVisits: z.number(),
});
export type Overview = z.output<typeof OverviewSchema>;

export const VisitDetailSchema = z.object({ today: Day, visit: VisitViewSchema });

export const DayWorkoutsSchema = z.object({
  /** done workouts of the day that no visit holds */
  workouts: z.array(WorkoutBriefSchema),
});
export type DayWorkouts = z.output<typeof DayWorkoutsSchema>;

export const ReadWordsSchema = z.object({
  workout: VisitWorkoutSchema,
  lines: z.array(z.string()),
  unparsed: z.array(z.string()),
});
export type ReadWords = z.output<typeof ReadWordsSchema>;
