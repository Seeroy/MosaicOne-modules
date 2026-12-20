import { defineEntity, type EntityDefinition, type Localized } from "@mosaic/sdk";
import type { z } from "zod";
import {
  ExpenseFields,
  FuelFields,
  MileageFields,
  RepairFields,
  TireWorkFields,
} from "../../shared/input.ts";
import { evaluationOf, lookAt } from "../actions/look.ts";
import { satisfiedBy } from "../actions/maintenance.ts";
import { rememberOwner } from "../actions/owner.ts";
import { planRecord, type RecordFields } from "../actions/plan.ts";
import { writeRecord } from "../actions/records.ts";
import type { CarDb } from "../db.ts";
import { CHANGED } from "../module.ts";
import type { Services } from "../services.ts";
import { createStores } from "../stores/index.ts";
import { cardOf, ENTITY } from "./names.ts";

type RecordEntity = "fuel" | "repair" | "expense" | "mileage" | "tireWork";

function recordEntity<Schema extends z.ZodType>(
  services: Services,
  name: RecordEntity,
  title: Localized,
  schema: Schema,
  fieldsOf: (payload: z.output<Schema>) => RecordFields,
): EntityDefinition<Schema, CarDb> {
  return defineEntity<Schema, CarDb>({
    name: ENTITY[name],
    title,
    schema,
    card: cardOf(name),
    events: { created: CHANGED },
    evaluate: async (ctx, payload) => {
      const planned = await planRecord(services, services, ctx, fieldsOf(payload), "chat");
      const [look, completes] = await Promise.all([
        lookAt(services, ctx.userId, planned.car, planned.fields),
        satisfiedBy(services, ctx, { ...planned.fields, items: planned.items }),
      ]);
      return evaluationOf(
        look,
        ctx,
        completes.map((reminder) => reminder.title),
      );
    },
    commit: async (ctx, payload, tx) => {
      const stores = createStores(tx);
      const planned = await planRecord(services, stores, ctx, fieldsOf(payload), "chat");
      await rememberOwner(services, ctx);
      return { id: await writeRecord(services, stores, ctx, planned) };
    },
  });
}

export const fuelEntity = (services: Services) =>
  recordEntity(services, "fuel", { ru: "Заправка", en: "Fill-up" }, FuelFields, (payload) => ({
    type: "fuel",
    ...payload,
  }));

export const repairEntity = (services: Services) =>
  recordEntity(services, "repair", { ru: "Ремонт", en: "Repair" }, RepairFields, (payload) => ({
    type: "repair",
    ...payload,
  }));

export const expenseEntity = (services: Services) =>
  recordEntity(
    services,
    "expense",
    { ru: "Расход на машину", en: "Car expense" },
    ExpenseFields,
    (payload) => ({ type: "expense", ...payload }),
  );

export const mileageEntity = (services: Services) =>
  recordEntity(services, "mileage", { ru: "Пробег", en: "Odometer" }, MileageFields, (payload) => ({
    type: "mileage",
    ...payload,
  }));

export const tireWorkEntity = (services: Services) =>
  recordEntity(
    services,
    "tireWork",
    { ru: "Шиномонтаж", en: "Tyre work" },
    TireWorkFields,
    (payload) => ({ type: "tires", ...payload }),
  );
