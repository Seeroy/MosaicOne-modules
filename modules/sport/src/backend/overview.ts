import { PAGE_SIZE } from "../shared/limits.ts";
import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { levelOf, loadOf } from "../domain/load.ts";
import type { Exercise, Workout } from "../domain/model.ts";
import { METRICS_OF, seriesOf } from "../domain/progress.ts";
import {
  beatenIn,
  measureOfSessions,
  recordsOf,
  type Session,
  sessionsOf,
} from "../domain/records.ts";
import { totalsBetween, usualBefore, weeksOf } from "../domain/weekly.ts";
import type { ExerciseDetail, ExerciseSummary, Journal, Progress } from "../shared/contract.ts";
import { shiftDay, weekStart } from "../shared/days.ts";
import { mustExercise } from "./actions/exercises.ts";
import { recordBook, viewOf } from "./present.ts";
import type { Services } from "./services.ts";

const SPARK = 12;
const WEEKS = 12;
const SESSIONS_SHOWN = 30;

const ascending = (a: Workout, b: Workout): number =>
  a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? "");

export async function journalScreen(
  services: Services,
  who: OwnerContext,
  asked: { week?: string | undefined; shown?: number | undefined },
): Promise<Journal> {
  const today = todayIn(who.timeZone, services.now());
  const [journal, exercises] = await Promise.all([
    services.workouts.list(who.userId),
    services.exercises.list(who.userId),
  ]);
  const from = weekStart(asked.week ?? today);
  const records = recordBook(journal);
  const view = (workout: Workout) => viewOf(workout, { today, locale: who.locale, records });
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = shiftDay(from, index);
    const there = journal.filter((workout) => workout.date === date).toSorted(ascending);
    const sum = (status: Workout["status"]): number =>
      there
        .filter((item) => item.status === status)
        .reduce((total, item) => total + loadOf(item), 0);
    return { date, load: sum("done"), plannedLoad: sum("planned"), workouts: there.map(view) };
  });
  const past = journal.filter((workout) => workout.status !== "planned");
  const shown = asked.shown ?? PAGE_SIZE;
  return {
    today,
    week: {
      from,
      days,
      totals: totalsBetween(journal, from, 7),
      usual: usualBefore(journal, from),
    },
    upcoming: journal
      .filter((workout) => workout.status === "planned")
      .toSorted(ascending)
      .map(view),
    history: past.slice(0, shown).map(view),
    more: past.length > shown,
    exerciseNames: exercises.map((exercise) => exercise.name),
  };
}

export function summaryOfExercise(
  exercise: Exercise,
  sessions: readonly Session[],
): ExerciseSummary | null {
  const last = sessions.at(-1);
  if (!last) return null;
  const measure = measureOfSessions(sessions);
  const metric = METRICS_OF[measure][0];
  return {
    id: exercise.id,
    name: exercise.name,
    kind: exercise.kind,
    measure,
    sessions: sessions.length,
    last: last.date,
    headline: recordsOf(sessions)[0] ?? null,
    spark: seriesOf(sessions, metric)
      .slice(-SPARK)
      .map((point) => point.value),
  };
}

/** exercises with a history, the one trained last first */
export const summariesOf = (
  exercises: readonly Exercise[],
  journal: readonly Workout[],
): ExerciseSummary[] =>
  exercises
    .flatMap((exercise) => summaryOfExercise(exercise, sessionsOf(journal, exercise.id)) ?? [])
    .toSorted((a, b) => b.last.localeCompare(a.last) || b.sessions - a.sessions);

export async function progressScreen(services: Services, who: OwnerContext): Promise<Progress> {
  const today = todayIn(who.timeZone, services.now());
  const [journal, exercises] = await Promise.all([
    services.workouts.list(who.userId),
    services.exercises.list(who.userId),
  ]);
  return {
    today,
    weeks: weeksOf(journal, today, WEEKS),
    exercises: summariesOf(exercises, journal),
  };
}

export async function exerciseScreen(
  services: Services,
  who: OwnerContext,
  nameOrId: string,
): Promise<ExerciseDetail> {
  const exercise = await mustExercise(services, who.userId, nameOrId);
  const [journal, all] = await Promise.all([
    services.workouts.list(who.userId),
    services.exercises.list(who.userId),
  ]);
  const sessions = sessionsOf(journal, exercise.id);
  const measure = measureOfSessions(sessions);
  return {
    today: todayIn(who.timeZone, services.now()),
    exercise: { ...exercise, measure },
    series: METRICS_OF[measure].map((metric) => ({ metric, points: seriesOf(sessions, metric) })),
    records: recordsOf(sessions),
    history: sessions
      .toReversed()
      .slice(0, SESSIONS_SHOWN)
      .map(({ workoutId, date, sets }) => ({ workoutId, date, sets })),
    others: all.filter((item) => item.id !== exercise.id).map(({ id, name }) => ({ id, name })),
  };
}

/** one week in numbers, counted in code so a model only has to put them into words */
export async function weekSummary(
  services: Services,
  who: OwnerContext,
  asked: { week?: string | undefined },
) {
  const today = todayIn(who.timeZone, services.now());
  const from = weekStart(asked.week ?? today);
  const end = shiftDay(from, 7);
  const [journal, exercises] = await Promise.all([
    services.workouts.list(who.userId),
    services.exercises.list(who.userId),
  ]);
  const inside = journal.filter((item) => item.date >= from && item.date < end);
  const usual = usualBefore(journal, from);
  const records = exercises.flatMap((exercise) => {
    const sessions = sessionsOf(journal, exercise.id);
    return inside.flatMap((workout) =>
      beatenIn(sessions, workout.id).map((type) => ({
        exercise: exercise.name,
        type,
        date: workout.date,
      })),
    );
  });
  return {
    from,
    to: shiftDay(from, 6),
    totals: totalsBetween(journal, from, 7),
    usualWeek: usual,
    tooLittleToCompare: usual === null,
    days: Array.from({ length: 7 }, (_, index) => {
      const date = shiftDay(from, index);
      const load = inside
        .filter((item) => item.date === date && item.status === "done")
        .reduce((total, item) => total + loadOf(item), 0);
      return { date, load, level: levelOf(load) };
    }),
    stillPlanned: inside.filter((item) => item.status === "planned").length,
    skipped: inside.filter((item) => item.status === "skipped").length,
    newRecords: records,
  };
}
