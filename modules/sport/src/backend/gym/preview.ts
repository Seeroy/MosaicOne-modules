import { describeWhen, type OwnerContext, type ToolPreview } from "@mosaic/sdk";
import type { LogVisitInput } from "../../shared/gym/input.ts";
import { planVisit } from "./actions/visits.ts";
import { existingWorkout, toldWorkout } from "./actions/visit-workout.ts";
import { chargeText } from "./present.ts";
import type { Services } from "../services.ts";
import { titleOf } from "../present.ts";
import { exerciseText } from "../words.ts";
import { gymWordsOf } from "./words.ts";

type Row = { label: string; value: string };

async function workoutRows(
  services: Services,
  who: OwnerContext,
  input: LogVisitInput,
  day: string,
): Promise<Row[]> {
  const words = gymWordsOf(who.locale);
  const { workout, workoutId } = input;
  if (!toldWorkout(workout)) {
    if (!workoutId) return [];
    const found = await existingWorkout(services, who.userId, day, workoutId);
    return [{ label: words.workout, value: titleOf(found, who.locale) }];
  }
  const lines = (workout.exercises ?? []).map((exercise) => exerciseText(exercise, who.locale));
  return [
    { label: words.workout, value: workout.title || (lines.length > 0 ? "" : words.visit) },
    ...lines.map((value, index) => ({ label: `${index + 1}`, value })),
    ...(workout.note ? [{ label: words.note, value: workout.note }] : []),
  ].filter((row) => row.value !== "");
}

/** The card the owner reads before a visit told in words is written; looking writes nothing */
export async function visitPreview(
  services: Services,
  who: OwnerContext,
  input: LogVisitInput,
): Promise<ToolPreview> {
  const words = gymWordsOf(who.locale);
  const plan = await planVisit(services, who, input);
  const rows: Row[] = [
    { label: words.date, value: describeWhen(plan.day, who.timeZone, who.locale) },
  ];
  if (input.time) rows.push({ label: words.time, value: input.time });
  rows.push(
    plan.charge
      ? { label: words.membership, value: chargeText(plan.charge, who.locale) }
      : { label: words.joins, value: words.joinsText },
  );
  rows.push(...(await workoutRows(services, who, input, plan.day)));
  if (input.note) rows.push({ label: words.note, value: input.note });
  return { kind: "properties", rows };
}
