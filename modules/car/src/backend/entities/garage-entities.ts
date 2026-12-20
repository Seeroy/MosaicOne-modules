import { defineEntity } from "@mosaic/sdk";
import { CarFields, ScheduleFields, TireSwapFields } from "../../shared/input.ts";
import { findCar, mustBeOwned, normalizePlate, saveCar } from "../actions/cars.ts";
import { rememberOwner } from "../actions/owner.ts";
import { replaceSchedule } from "../actions/schedule.ts";
import { planSwap, writeSwap } from "../actions/tires.ts";
import type { CarDb } from "../db.ts";
import { CHANGED } from "../module.ts";
import type { Services } from "../services.ts";
import { createStores } from "../stores/index.ts";
import { wordsOf } from "../words.ts";
import { cardOf, ENTITY } from "./names.ts";

export const carEntity = (services: Services) =>
  defineEntity<typeof CarFields, CarDb>({
    name: ENTITY.car,
    title: { ru: "Машина", en: "Car" },
    schema: CarFields,
    card: cardOf("car"),
    events: { created: CHANGED, updated: CHANGED },
    evaluate: async (ctx, payload) => {
      if (payload.car !== undefined || !payload.plate) return {};
      const plate = normalizePlate(payload.plate);
      const twin = (await services.cars.list(ctx.userId)).find((car) => car.plate === plate);
      return twin
        ? {
            duplicateOf: twin.id,
            note: wordsOf(ctx.locale)("warnings.samePlate", { name: twin.name }),
          }
        : {};
    },
    commit: async (ctx, payload, tx) => {
      await rememberOwner(services, ctx);
      return saveCar(createStores(tx), ctx, payload, wordsOf(ctx.locale)("car.unnamed"));
    },
  });

export const tireSwapEntity = (services: Services) =>
  defineEntity<typeof TireSwapFields, CarDb>({
    name: ENTITY.tireSwap,
    title: { ru: "Смена шин", en: "Tyre swap" },
    schema: TireSwapFields,
    card: cardOf("tireSwap"),
    events: { created: CHANGED },
    evaluate: async (ctx, payload) => {
      await planSwap(services, services, ctx, payload);
      return {};
    },
    commit: async (ctx, payload, tx) => {
      await rememberOwner(services, ctx);
      const { id } = await writeSwap(services, createStores(tx), ctx, payload, "chat");
      return { id };
    },
  });

export const scheduleEntity = (services: Services) =>
  defineEntity<typeof ScheduleFields, CarDb>({
    name: ENTITY.schedule,
    title: { ru: "Регламент ТО", en: "Maintenance schedule" },
    schema: ScheduleFields,
    card: cardOf("schedule"),
    events: { created: CHANGED, updated: CHANGED },
    evaluate: async (ctx, payload) => {
      const car = mustBeOwned(await findCar(services, ctx.userId, payload.car));
      const before = (await services.schedule.list(ctx.userId, car.id)).length;
      return before > 0
        ? { note: wordsOf(ctx.locale)("warnings.scheduleReplaced", { n: before }) }
        : {};
    },
    commit: async (ctx, payload, tx) => {
      await rememberOwner(services, ctx);
      return replaceSchedule(createStores(tx), ctx.userId, payload);
    },
  });
