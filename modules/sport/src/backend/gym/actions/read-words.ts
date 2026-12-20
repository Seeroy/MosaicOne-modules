import type { OwnerContext } from "@mosaic/sdk";
import { parseWorkout } from "../../../domain/parse/parse.ts";
import { SportError } from "../../errors.ts";
import type { ReadWords } from "../../../shared/gym/contract.ts";
import { MAX_NOTE } from "../../../shared/limits.ts";
import type { Services } from "../../services.ts";
import { exerciseText } from "../../words.ts";
import { todayOf } from "./held.ts";

/** the workout of a visit told in words, read without a model; nothing is saved by reading it */
export function readWords(services: Services, who: OwnerContext, text: string): ReadWords {
  const today = todayOf(services, who);
  const { fields: read, unparsed } = parseWorkout(text, { today, locale: who.locale });
  const { date: _date, status: _status, ...fields } = read;
  if (fields.exercises.length === 0) {
    throw new SportError("SPORT_NOT_UNDERSTOOD", "no exercise could be told from the words");
  }
  const note = unparsed.join(", ").slice(0, MAX_NOTE);
  return {
    // what the code could not read goes along, so nothing told is lost
    workout: { ...fields, ...(note && { note }) },
    lines: fields.exercises.map((exercise) => exerciseText(exercise, who.locale)),
    unparsed,
  };
}
