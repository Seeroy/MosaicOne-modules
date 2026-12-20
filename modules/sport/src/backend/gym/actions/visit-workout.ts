import type { OwnerContext } from "@mosaic/sdk";
import type { Workout } from "../../../domain/model.ts";
import { shiftDay } from "../../../shared/days.ts";
import { SportError } from "../../errors.ts";
import type { VisitWorkout } from "../../../shared/gym/input.ts";
import { newRecord, recordOf } from "../../actions/workouts.ts";
import type { Stores } from "../../stores/index.ts";

export interface WorkoutLink {
  workoutId: string | null;
  /** the workout was written together with the visit */
  ownsWorkout: boolean;
}

export const NO_WORKOUT: WorkoutLink = { workoutId: null, ownsWorkout: false };

export interface AskedWorkout {
  workout?: VisitWorkout | undefined;
  workoutId?: string | null | undefined;
}

/** an empty object is not a workout */
export const toldWorkout = (workout: VisitWorkout | undefined): workout is VisitWorkout =>
  workout !== undefined &&
  Object.values(workout).some((value) =>
    Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && value !== "",
  );

export const brings = ({ workout, workoutId }: AskedWorkout): boolean =>
  toldWorkout(workout) || typeof workoutId === "string";

/** the done workouts of one day */
export const doneOn = (stores: Stores, userId: string, day: string): Promise<Workout[]> =>
  stores.workouts.list(userId, { from: day, to: shiftDay(day, 1), status: "done" });

/** a done workout of that day which no other visit holds */
export async function existingWorkout(
  stores: Stores,
  userId: string,
  day: string,
  workoutId: string,
  visitId?: string,
): Promise<Workout> {
  const found = (await doneOn(stores, userId, day)).find((workout) => workout.id === workoutId);
  if (!found) {
    throw new SportError(
      "SPORT_NOT_FOUND",
      `no done workout of ${day} with this id, see sport.journal`,
    );
  }
  const holder = await stores.visits.byWorkout(userId, workoutId);
  if (holder && holder.id !== visitId) throw new SportError("SPORT_WORKOUT_TAKEN");
  return found;
}

/** a workout written with a visit follows it to another day */
export async function moveOwned(
  stores: Stores,
  userId: string,
  { workoutId, ownsWorkout }: WorkoutLink,
  date: string,
): Promise<void> {
  const workout = ownsWorkout && workoutId ? await stores.workouts.get(userId, workoutId) : null;
  if (workout) await stores.workouts.replace(userId, workout.id, { ...recordOf(workout), date });
}

/** writes the told workout into the journal, or finds the existing one; null when none was asked for */
export async function linkWorkout(
  stores: Stores,
  who: OwnerContext,
  asked: AskedWorkout,
  at: { day: string; today: string; time: string | null; visitId?: string },
): Promise<WorkoutLink | null> {
  if (toldWorkout(asked.workout)) {
    const draft = {
      ...(at.time && { time: at.time }),
      ...asked.workout,
      date: at.day,
      status: "done" as const,
    };
    const record = await newRecord(stores, who, draft, at.today);
    return { workoutId: await stores.workouts.insert(who.userId, record), ownsWorkout: true };
  }
  if (!asked.workoutId) return null;
  await existingWorkout(stores, who.userId, at.day, asked.workoutId, at.visitId);
  return { workoutId: asked.workoutId, ownsWorkout: false };
}
