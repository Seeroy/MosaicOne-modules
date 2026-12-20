import type { OwnerContext } from "@mosaic/sdk";
import { type Charge, chargeFor } from "../../../domain/gym/charge.ts";
import type { Visit } from "../../../domain/gym/model.ts";
import { daysBack } from "../../../shared/days.ts";
import { SportError } from "../../errors.ts";
import type { LogVisitInput, SaveVisitInput } from "../../../shared/gym/input.ts";
import { BACKDATE_DAYS } from "../../../shared/gym/limits.ts";
import type { Services } from "../../services.ts";
import type { Stores } from "../../stores/index.ts";
import type { VisitRecord } from "../../stores/visit-store.ts";
import { heldBy, todayOf } from "./held.ts";
import { settle } from "./notices.ts";
import {
  type AskedWorkout,
  brings,
  linkWorkout,
  moveOwned,
  NO_WORKOUT,
  toldWorkout,
  type WorkoutLink,
} from "./visit-workout.ts";

/** what a mark or a change did, which is all "Undo" needs */
export interface Marked {
  visitId: string;
  /** null for a new visit */
  before: Visit | null;
  /** the workout written by this call */
  addedWorkoutId: string | null;
}

export interface VisitPlan {
  day: string;
  /** the visit of that day the workout joins instead of a new one */
  joins: Visit | null;
  ordinal: number;
  /** null when it joins a visit that is already charged or left uncharged */
  charge: Charge | null;
}

function mustBeMarkable(day: string, today: string): void {
  if (daysBack(today, BACKDATE_DAYS).includes(day)) return;
  throw new SportError(
    "SPORT_VISIT_DATE",
    `a visit is marked for today ${today} or the ${BACKDATE_DAYS} days before`,
  );
}

const alreadyThere = (day: string): SportError =>
  new SportError(
    "SPORT_ALREADY_VISITED",
    `${day} already has a visit; pass second: true only if the owner went twice`,
  );

const nextOrdinal = (there: readonly Visit[]): number =>
  Math.max(0, ...there.map((visit) => visit.ordinal)) + 1;

const visitsOf = (services: Services, userId: string, day: string): Promise<Visit[]> =>
  services.visits.list(userId, { from: day, to: day });

/** what marking a visit would do; looking writes nothing */
export async function planVisit(
  services: Services,
  who: OwnerContext,
  input: Pick<LogVisitInput, "date" | "second"> & AskedWorkout,
): Promise<VisitPlan> {
  const today = todayOf(services, who);
  const day = input.date ?? today;
  mustBeMarkable(day, today);
  const there = await visitsOf(services, who.userId, day);
  const [latest] = there;
  if (latest && !input.second) {
    if (!brings(input) || latest.workoutId !== null) throw alreadyThere(day);
    return { day, joins: latest, ordinal: latest.ordinal, charge: null };
  }
  const charge = chargeFor(await heldBy(services, who), day);
  return { day, joins: null, ordinal: nextOrdinal(there), charge };
}

/** a doubled tap gets past the plan and stops at the index of the day */
const isDoubled = (error: unknown): boolean =>
  error instanceof Error && error.message.includes("visit_day_idx");

/** a visit and its workout are written or refused as one */
async function asOne<Result>(
  services: Services,
  day: string,
  write: (stores: Stores) => Promise<Result>,
): Promise<Result> {
  try {
    return await services.atomically(write);
  } catch (error: unknown) {
    throw isDoubled(error) ? alreadyThere(day) : error;
  }
}

const addedBy = (link: WorkoutLink | null | undefined): string | null =>
  link?.ownsWorkout ? link.workoutId : null;

export async function markVisit(
  services: Services,
  who: OwnerContext,
  input: Omit<SaveVisitInput, "id">,
): Promise<Marked> {
  const plan = await planVisit(services, who, input);
  const { joins, day } = plan;
  const time = input.time ?? joins?.time ?? null;
  const today = todayOf(services, who);
  const { visitId, link } = await asOne(services, day, async (stores) => {
    const asked = await linkWorkout(stores, who, input, { day, today, time });
    const record: VisitRecord = {
      ...(joins ?? {
        date: day,
        ordinal: plan.ordinal,
        membershipId: plan.charge?.held?.membership.id ?? null,
        note: "",
        ...NO_WORKOUT,
      }),
      ...asked,
      time,
      ...(input.note !== undefined && { note: input.note }),
    };
    if (!joins) return { visitId: await stores.visits.insert(who.userId, record), link: asked };
    await stores.visits.update(who.userId, joins.id, record);
    return { visitId: joins.id, link: asked };
  });
  await settle(services, who);
  return { visitId, before: joins, addedWorkoutId: addedBy(link) };
}

export async function mustVisit(services: Services, userId: string, id: string): Promise<Visit> {
  const visit = await services.visits.get(userId, id);
  if (!visit) throw new SportError("SPORT_NOT_FOUND", "no such visit, sport.visits lists them");
  return visit;
}

/** undefined keeps the link as it is */
async function relinked(
  stores: Stores,
  who: OwnerContext,
  before: Visit,
  input: AskedWorkout,
  at: { day: string; today: string; time: string | null },
): Promise<WorkoutLink | undefined> {
  const unchanged = !toldWorkout(input.workout) && input.workoutId === before.workoutId;
  if (unchanged) return undefined;
  if (input.workoutId === null && !toldWorkout(input.workout)) return NO_WORKOUT;
  return (await linkWorkout(stores, who, input, { ...at, visitId: before.id })) ?? undefined;
}

/** an uncharged visit, or one moved to another day, looks for a membership again */
async function rechargeOf(
  services: Services,
  who: OwnerContext,
  before: Visit,
  day: string,
): Promise<string | null> {
  if (day === before.date && before.membershipId !== null) return before.membershipId;
  const charge = chargeFor(await heldBy(services, who, before), day);
  return charge.held?.membership.id ?? null;
}

export async function changeVisit(
  services: Services,
  who: OwnerContext,
  id: string,
  input: Omit<SaveVisitInput, "id">,
): Promise<Marked> {
  const before = await mustVisit(services, who.userId, id);
  const today = todayOf(services, who);
  const day = input.date ?? before.date;
  let { ordinal } = before;
  if (day !== before.date) {
    mustBeMarkable(day, today);
    const there = await visitsOf(services, who.userId, day);
    if (there.length > 0 && !input.second) throw alreadyThere(day);
    ordinal = nextOrdinal(there);
  }
  const time = input.time === undefined ? before.time : input.time;
  const membershipId = await rechargeOf(services, who, before, day);
  const link = await asOne(services, day, async (stores) => {
    const next = await relinked(stores, who, before, input, { day, today, time });
    if (day !== before.date && !next) await moveOwned(stores, who.userId, before, day);
    await stores.visits.update(who.userId, id, {
      ...before,
      ...next,
      date: day,
      ordinal,
      time,
      membershipId,
      note: input.note ?? before.note,
    });
    return next;
  });
  await settle(services, who);
  return { visitId: id, before, addedWorkoutId: addedBy(link) };
}

/** a visit as it was, without a workout or a membership deleted since */
async function restorable(stores: Stores, userId: string, visit: Visit): Promise<Visit> {
  const workout = visit.workoutId ? await stores.workouts.get(userId, visit.workoutId) : null;
  const paid = visit.membershipId ? await stores.memberships.get(userId, visit.membershipId) : null;
  return {
    ...visit,
    ...(!workout && NO_WORKOUT),
    ...(!paid && { membershipId: null }),
  };
}

export async function undoMark(services: Services, who: OwnerContext, done: Marked): Promise<void> {
  const { userId } = who;
  await services.atomically(async (stores) => {
    if (done.before) {
      const before = await restorable(stores, userId, done.before);
      const now = await stores.visits.get(userId, done.visitId);
      if (now && now.date !== before.date) await moveOwned(stores, userId, before, before.date);
      await stores.visits.update(userId, done.visitId, before);
    } else {
      await stores.visits.remove(userId, done.visitId);
    }
    if (done.addedWorkoutId) await stores.workouts.remove(userId, done.addedWorkoutId);
  });
  await settle(services, who);
}

export async function removeVisit(
  services: Services,
  who: OwnerContext,
  id: string,
): Promise<{ removed: boolean }> {
  const visit = await mustVisit(services, who.userId, id);
  const removed = await services.atomically(async (stores) => {
    const gone = await stores.visits.remove(who.userId, id);
    if (gone && visit.ownsWorkout && visit.workoutId) {
      await stores.workouts.remove(who.userId, visit.workoutId);
    }
    return gone;
  });
  await settle(services, who);
  return { removed };
}
