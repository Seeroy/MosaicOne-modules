import { durationOf } from "../../domain/load.ts";
import type { Workout } from "../../domain/model.ts";
import type { Charge } from "../../domain/gym/charge.ts";
import type { Visit } from "../../domain/gym/model.ts";
import type { Held } from "../../domain/gym/state.ts";
import type { MembershipView, VisitView, WorkoutBrief } from "../../shared/gym/contract.ts";
import { titleOf } from "../present.ts";
import type { Services } from "../services.ts";
import { exerciseText } from "../words.ts";
import { gymWordsOf } from "./words.ts";

/** the workouts behind a list of visits, read in one go */
export const workoutsOf = (
  services: Services,
  userId: string,
  visits: readonly Visit[],
): Promise<Workout[]> =>
  services.workouts.byIds(
    userId,
    visits.flatMap((visit) => visit.workoutId ?? []),
  );

export const membershipView = ({ membership, state }: Held): MembershipView => ({
  ...membership,
  ...state,
});

export const workoutBrief = (workout: Workout, locale: string): WorkoutBrief => ({
  id: workout.id,
  title: titleOf(workout, locale),
  minutes: durationOf(workout).minutes,
  exercises: workout.entries.map((entry) => exerciseText(entry, locale)),
});

export interface Around {
  memberships: readonly Held[];
  /** the workouts the visits hold */
  workouts: readonly Workout[];
  locale: string;
}

export function visitView(visit: Visit, { memberships, workouts, locale }: Around): VisitView {
  const found = workouts.find((workout) => workout.id === visit.workoutId);
  const workout = found ? workoutBrief(found, locale) : null;
  return {
    id: visit.id,
    date: visit.date,
    time: visit.time,
    membershipId: visit.membershipId,
    club:
      memberships.find((held) => held.membership.id === visit.membershipId)?.membership.club ??
      null,
    workoutId: workout?.id ?? null,
    workoutTitle: workout?.title ?? "",
    workoutOwned: workout !== null && visit.ownsWorkout,
    workout,
    note: visit.note,
  };
}

/** one line about where a visit goes, as the card before the write says it */
export function chargeText(charge: Charge, locale: string): string {
  const words = gymWordsOf(locale);
  if (!charge.held) return words.uncharged[charge.reason];
  const { membership, state } = charge.held;
  if (state.left === null || membership.visitsTotal === null) {
    return words.unlimited(membership.club);
  }
  return words.remains(membership.club, state.left - 1, membership.visitsTotal);
}

/** a membership as the model reads it */
export const membershipLine = ({ membership, state }: Held, locale: string) => ({
  id: membership.id,
  club: membership.club,
  kind: membership.kind,
  status: gymWordsOf(locale).statuses[state.status],
  startsOn: membership.startsOn,
  endsOn: state.end,
  daysLeft: state.daysLeft,
  visits: membership.visitsTotal,
  used: state.used,
  left: state.left,
  freeze: state.freeze && { from: state.freeze.from, until: state.freeze.until },
});

export const visitLine = (view: VisitView) => ({
  id: view.id,
  date: view.date,
  time: view.time,
  charged: view.club,
  workout: view.workoutId && { id: view.workoutId, title: view.workoutTitle },
  exercises: view.workout?.exercises,
  note: view.note || undefined,
});
