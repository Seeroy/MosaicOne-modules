import { type LinkableKind, type LinkableRecord, uuidsOf } from "@mosaic/sdk";
import type { Exercise, Program, Workout } from "../domain/model.ts";
import { nameKey } from "../shared/names.ts";
import { titleOf } from "./present.ts";
import type { Services } from "./services.ts";
import { dayMonth, wordsOf } from "./words.ts";

const holds = (query: string, ...texts: string[]): boolean =>
  nameKey(texts.join(" ")).includes(nameKey(query));

const workoutRecord = (workout: Workout, locale: string): LinkableRecord => ({
  id: workout.id,
  title: titleOf(workout, locale),
  subtitle: `${wordsOf(locale).kinds[workout.kind]} · ${dayMonth(workout.date)}.${workout.date.slice(0, 4)}`,
  muted: workout.status !== "done",
});

function workouts(services: Services): LinkableKind {
  return {
    entity: "workout",
    title: { ru: "Тренировка", en: "Workout" },
    icon: "timer",
    resolve: async ({ userId, ids, locale }) =>
      (await services.workouts.byIds(userId, uuidsOf(ids))).map((item) =>
        workoutRecord(item, locale),
      ),
    // newest first
    search: async ({ userId, query, limit, locale }) =>
      (await services.workouts.list(userId))
        .filter((item) =>
          holds(
            query,
            titleOf(item, locale),
            item.note,
            dayMonth(item.date),
            ...item.entries.map((entry) => entry.name),
          ),
        )
        .slice(0, limit)
        .map((item) => workoutRecord(item, locale)),
  };
}

const programRecord = (program: Program): LinkableRecord => ({
  id: program.id,
  title: program.name,
  subtitle: program.days.map((day) => day.name).join(", "),
  muted: !program.active,
});

function programs(services: Services): LinkableKind {
  return {
    entity: "program",
    title: { ru: "Программа тренировок", en: "Training program" },
    icon: "repeat",
    resolve: async ({ userId, ids }) => {
      const wanted = new Set(uuidsOf(ids));
      return (await services.programs.list(userId))
        .filter((item) => wanted.has(item.id))
        .map(programRecord);
    },
    search: async ({ userId, query, limit }) =>
      (await services.programs.list(userId))
        .filter((item) => holds(query, item.name, item.note))
        .slice(0, limit)
        .map(programRecord),
  };
}

const exerciseRecord = (exercise: Exercise, locale: string): LinkableRecord => ({
  id: exercise.id,
  title: exercise.name,
  subtitle: wordsOf(locale).kinds[exercise.kind],
});

function exercises(services: Services): LinkableKind {
  return {
    entity: "exercise",
    title: { ru: "Упражнение", en: "Exercise" },
    icon: "star",
    resolve: async ({ userId, ids, locale }) => {
      const wanted = new Set(uuidsOf(ids));
      return (await services.exercises.list(userId))
        .filter((item) => wanted.has(item.id))
        .map((item) => exerciseRecord(item, locale));
    },
    search: async ({ userId, query, limit, locale }) =>
      (await services.exercises.list(userId))
        .filter((item) => holds(query, item.name, ...item.aliases))
        .slice(0, limit)
        .map((item) => exerciseRecord(item, locale)),
  };
}

/** Workouts, programs and exercises the owner may link to records of any module */
export const linkableSport = (services: Services): LinkableKind[] => [
  workouts(services),
  programs(services),
  exercises(services),
];
