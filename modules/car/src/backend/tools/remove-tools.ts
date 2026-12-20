import type { ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { CarRef, Id, RecordIdInput } from "../../shared/input.ts";
import { findCar, mustCar, removeCar } from "../actions/cars.ts";
import { mustEntry, removeRecord } from "../actions/records.ts";
import { mustReminder } from "../actions/reminders.ts";
import { mustSet, setTitle } from "../actions/tires.ts";
import type { Services } from "../services.ts";
import { kmText, moneyText, numberText, wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";
import { removeFactory } from "./remove-factory.ts";

export function removeTools(services: Services): ToolDefinition[] {
  const remove = removeFactory(services);

  return [
    remove(
      "car.remove_record",
      LABELS.removeRecord,
      "Delete a record of the journal for good",
      RecordIdInput,
      async ({ id }, ctx) => {
        const entry = await mustEntry(services, ctx.userId, id);
        const car = await mustCar(services, ctx.userId, entry.carId);
        const t = wordsOf(ctx.locale);
        return t("confirm.record", {
          what: [
            entry.title ?? t(`types.${entry.type}`),
            entry.cost === null ? "" : moneyText(entry.cost, car.currency, ctx.locale),
            entry.odometer === null ? "" : kmText(entry.odometer, ctx.locale),
          ]
            .filter(Boolean)
            .join(", "),
          car: car.name,
        });
      },
      ({ id }, ctx) => removeRecord(services, ctx.userId, id),
    ),
    remove(
      "car.remove_car",
      LABELS.removeCar,
      "Delete a car with its whole journal, tyres and policies for good. A sold car goes to car.archive instead",
      z.object({ car: CarRef }),
      async ({ car: ref }, ctx) => {
        const car = await findCar(services, ctx.userId, ref);
        const { count } = await services.entries.totals(ctx.userId, { carId: car.id });
        return wordsOf(ctx.locale)("confirm.car", {
          name: car.name,
          n: numberText(count, ctx.locale),
        });
      },
      async ({ car: ref }, ctx) =>
        removeCar(services, ctx.userId, (await findCar(services, ctx.userId, ref)).id),
    ),
    remove(
      "car.remove_tire_set",
      LABELS.removeTireSet,
      "Delete a tyre set entered by mistake. A worn out set is retired with car.save_tire_set",
      z.object({ id: Id }),
      async ({ id }, ctx) =>
        wordsOf(ctx.locale)("confirm.tireSet", {
          name: setTitle(await mustSet(services, ctx.userId, id), ctx.locale),
        }),
      async ({ id }, ctx) => {
        await mustSet(services, ctx.userId, id);
        await services.tires.remove(ctx.userId, id);
      },
    ),
    remove(
      "car.remove_reminder",
      LABELS.removeReminder,
      "Delete a maintenance reminder",
      z.object({ id: Id }),
      async ({ id }, ctx) =>
        wordsOf(ctx.locale)("confirm.reminder", {
          name: (await mustReminder(services, ctx.userId, id)).title,
        }),
      async ({ id }, ctx) => {
        await mustReminder(services, ctx.userId, id);
        await services.reminders.remove(ctx.userId, id);
      },
    ),
  ];
}
