import { z } from "zod";
import { Day, Id, Time, WorkoutFieldsSchema } from "../input.ts";
import { MAX_CLUB, MAX_VISIT_NOTE, MAX_VISITS } from "./limits.ts";
import { MEMBERSHIP_KINDS } from "./states.ts";

/** What the tools and routes of the gym take */

/** the workout told with a visit; its day is the day of the visit and it is done */
export const VisitWorkoutSchema = WorkoutFieldsSchema.omit({ date: true, status: true });
export type VisitWorkout = z.output<typeof VisitWorkoutSchema>;

const visit = {
  date: Day.optional().describe("today when left out, at most two days back"),
  second: z
    .boolean()
    .optional()
    .describe("one more visit on a day that already has one, only when the owner says so"),
};

export const CheckInInput = z.object({ ...visit, time: Time.optional() });

const told = {
  ...visit,
  time: Time.nullable().optional().describe("when the visit began, HH:mm"),
  note: z.string().trim().max(MAX_VISIT_NOTE).optional(),
  workout: VisitWorkoutSchema.optional().describe("what was done, written into the journal"),
};

export const LogVisitInput = z.object({
  ...told,
  workoutId: Id.optional().describe("a workout already in the journal, instead of workout"),
});
export type LogVisitInput = z.output<typeof LogVisitInput>;

export const SaveVisitInput = z.object({
  ...told,
  id: Id.optional().describe("the visit to change; left out, a new one is marked"),
  workoutId: Id.nullable().optional().describe("a workout of the journal, null unlinks"),
});
export type SaveVisitInput = z.output<typeof SaveVisitInput>;

export const MembershipInput = z.object({
  id: Id.optional().describe("the membership to change; left out, a new one is written"),
  club: z.string().trim().min(1).max(MAX_CLUB).optional().describe("the name of the club"),
  kind: z.enum(MEMBERSHIP_KINDS).optional().describe("told from `visits` when left out"),
  visits: z.number().int().min(1).max(MAX_VISITS).optional().describe("how many visits it holds"),
  usedBefore: z
    .number()
    .int()
    .min(0)
    .max(MAX_VISITS)
    .optional()
    .describe("visits spent before the hub started counting"),
  startsOn: Day.optional().describe("the first day, today when left out"),
  endsOn: Day.nullable()
    .optional()
    .describe("the last day; unlimited needs it, a pack of visits may go without"),
  note: z.string().trim().max(MAX_VISIT_NOTE).optional(),
});
export type MembershipInput = z.output<typeof MembershipInput>;

export const FreezeInput = z.object({
  id: Id.optional().describe("the membership; may be left out when there is only one to freeze"),
  from: Day.optional().describe("the first frozen day, today when left out"),
  until: Day.optional().describe("the last frozen day; left out, frozen until unfrozen"),
});
export type FreezeInput = z.output<typeof FreezeInput>;

export const UnfreezeInput = z.object({
  id: Id.optional().describe("the membership; may be left out when only one is frozen"),
});
export type UnfreezeInput = z.output<typeof UnfreezeInput>;
