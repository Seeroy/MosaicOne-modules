import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { parseWorkout } from "../../domain/parse/parse.ts";
import { weekdayOf } from "../../shared/days.ts";
import type { Described } from "../../shared/contract.ts";
import { SportError } from "../errors.ts";
import { type WorkoutFields, WorkoutFieldsSchema } from "../../shared/input.ts";
import { EXERCISE_KINDS } from "../../shared/kinds.ts";
import type { Services } from "../services.ts";

const SYSTEM = `You turn a description of a workout into JSON and answer with the JSON alone.
Shape: {"date"?: "YYYY-MM-DD", "time"?: "HH:mm", "minutes"?: number, "effort"?: 1-10, "avgHr"?: number, "note"?: string,
"exercises": [{"name": string, "kind": ${EXERCISE_KINDS.map((kind) => `"${kind}"`).join("|")},
"sets": [{"count"?: number, "reps"?: number, "weight"?: kilograms, "distance"?: meters, "seconds"?: number}]}]}
Exercise names are in the language of the text, nominative. Put nothing the text does not say.`;

const fieldsIn = (answer: string): WorkoutFields | null => {
  const found = /\{[\s\S]*\}/.exec(answer);
  if (!found) return null;
  try {
    const parsed = WorkoutFieldsSchema.safeParse(JSON.parse(found[0]));
    return parsed.success && (parsed.data.exercises?.length ?? 0) > 0 ? parsed.data : null;
  } catch (error: unknown) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
};

async function askModel(
  services: Services,
  who: OwnerContext,
  text: string,
  today: string,
): Promise<WorkoutFields | null> {
  try {
    const answer = await services.ctx.ai.complete({
      userId: who.userId,
      role: "fast",
      system: SYSTEM,
      prompt: `Today is ${today}, weekday ${weekdayOf(today)} counted from Monday.\n\n${text}`,
    });
    return fieldsIn(answer.text);
  } catch (error: unknown) {
    // no model, no limit left or a failing provider: the form works from what the code understood
    services.ctx.logger.info("a workout was read without the model", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

/** Words into the fields of a form: the code reads them, the model is asked only about what it could not */
export async function describeWorkout(
  services: Services,
  who: OwnerContext,
  text: string,
): Promise<Described> {
  const today = todayIn(who.timeZone, services.now());
  const parsed = parseWorkout(text, { today, locale: who.locale });
  const complete = parsed.unparsed.length === 0 && parsed.fields.exercises.length > 0;
  if (!complete) {
    const fields = await askModel(services, who, text, today);
    if (fields) return { workout: fields, unparsed: [], usedModel: true };
  }
  if (parsed.fields.exercises.length === 0 && parsed.fields.minutes === undefined) {
    throw new SportError("SPORT_NOT_UNDERSTOOD");
  }
  return { workout: parsed.fields, unparsed: parsed.unparsed, usedModel: false };
}
