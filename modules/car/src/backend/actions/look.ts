import type { DraftEvaluation, OwnerContext } from "@mosaic/sdk";
import { findSimilar, SIMILAR_WINDOW_MS, type Warning, warningsFor } from "../../domain/checks.ts";
import { fromMl } from "../../shared/units.ts";
import type { Car, EntryFields } from "../model.ts";
import type { Services } from "../services.ts";
import { kmText, numberText, wordsOf } from "../words.ts";

export interface Look {
  duplicate: { id: string; at: Date } | null;
  warnings: Warning[];
}

/** what is worth knowing before a record is saved: a twin of it, a strange odometer, too much fuel */
export async function lookAt(
  services: Services,
  userId: string,
  car: Car,
  fields: EntryFields,
  id?: string,
): Promise<Look> {
  const nearby = await services.entries.list(userId, {
    carId: car.id,
    type: fields.type,
    from: new Date(fields.at.getTime() - SIMILAR_WINDOW_MS),
    to: new Date(fields.at.getTime() + SIMILAR_WINDOW_MS + 1),
  });
  const twin = findSimilar({ ...fields, id }, nearby);
  const [previous, next] = await Promise.all([
    services.entries.odometerBefore(userId, car.id, fields.at, id),
    services.entries.odometerAfter(userId, car.id, fields.at, id),
  ]);
  return {
    duplicate: twin ? { id: twin.id, at: twin.at } : null,
    warnings: warningsFor(
      {
        odometer: fields.odometer,
        liters: fields.volumeMl === null ? undefined : fromMl(fields.volumeMl),
      },
      {
        previous: previous ?? (car.initialOdometer > 0 ? car.initialOdometer : null),
        next,
        tankLiters: car.tankLiters,
      },
    ),
  };
}

export function warningText(warning: Warning, locale: string): string {
  const t = wordsOf(locale);
  switch (warning.code) {
    case "tank_overflow":
      return t("warnings.tankOverflow", { n: numberText(warning.tank, locale) });
    case "odometer_below":
      return t("warnings.odometerBelow", { km: kmText(warning.km, locale) });
    case "odometer_jump":
      return t("warnings.odometerJump");
    case "odometer_above":
      return t("warnings.odometerAbove", { km: kmText(warning.km, locale) });
    default:
      return warning satisfies never;
  }
}

export function evaluationOf(
  look: Look,
  who: OwnerContext,
  /** the reminders saving the record would mark as done */
  completes: readonly string[] = [],
): DraftEvaluation {
  const notes = [
    ...(look.duplicate ? [wordsOf(who.locale)("warnings.duplicate")] : []),
    ...look.warnings.map((warning) => warningText(warning, who.locale)),
    ...(completes.length > 0
      ? [wordsOf(who.locale)("warnings.completes", { list: completes.join(", ") })]
      : []),
  ];
  return {
    ...(look.duplicate && { duplicateOf: look.duplicate.id }),
    ...(notes.length > 0 && { note: notes.join(". ") }),
  };
}
