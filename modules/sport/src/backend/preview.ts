import { describeWhen, type OwnerContext, todayIn, type ToolPreview } from "@mosaic/sdk";
import { sameExercise } from "../domain/parse/lexicon.ts";
import { expandSets } from "../domain/sets.ts";
import { shiftDay } from "../shared/days.ts";
import { formatMinutes } from "../shared/format.ts";
import { sessionOf, type WorkoutDraft } from "./actions/workouts.ts";
import type { Services } from "./services.ts";
import { exerciseText, wordsOf } from "./words.ts";

/** The card the owner reads before a workout told in words is written; looking writes nothing */
export async function workoutPreview(
  services: Services,
  who: OwnerContext,
  draft: WorkoutDraft,
): Promise<ToolPreview> {
  const words = wordsOf(who.locale);
  const today = todayIn(who.timeZone, services.now());
  const session = draft.program ? await sessionOf(services, who.userId, draft.program) : null;
  const date = draft.date ?? today;
  const exercises = (draft.exercises ?? session?.day.exercises ?? []).map((exercise) => ({
    name: exercise.name,
    sets: expandSets(exercise.sets),
  }));
  const status = draft.status ?? (date > today ? "planned" : "done");
  const title = draft.title || session?.day.name || (draft.kind && words.kinds[draft.kind]);
  const rows: Array<{ label: string; value: string }> = [
    {
      label: words.date,
      value: `${describeWhen(date, who.timeZone, who.locale)}, ${words.statuses[status]}`,
    },
  ];
  const add = (label: string, value: string | number | null | undefined): void => {
    if (value !== undefined && value !== null && value !== "") {
      rows.push({ label, value: String(value) });
    }
  };
  add(words.module, title);
  add(words.time, draft.time);
  exercises.forEach((exercise, index) => add(`${index + 1}`, exerciseText(exercise, who.locale)));
  add(words.length, draft.minutes ? formatMinutes(draft.minutes, who.locale) : null);
  add(words.effort, draft.effort ? `${draft.effort}/10` : null);
  add(words.heart, draft.avgHr);
  add(words.note, draft.note);
  const there = await services.workouts.list(who.userId, { from: date, to: shiftDay(date, 1) });
  const twin = there.some(
    (workout) =>
      exercises.length > 0 &&
      exercises.every((exercise) =>
        workout.entries.some((entry) => sameExercise(entry.name, exercise.name)),
      ),
  );
  if (twin) add(words.similar, words.similarText);
  return { kind: "properties", rows };
}
