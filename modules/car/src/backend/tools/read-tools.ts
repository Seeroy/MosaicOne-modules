import { defineTool, type ToolDefinition, type ToolRunContext } from "@mosaic/sdk";
import { z } from "zod";
import { CarRef, Day, RecordIdInput } from "../../shared/input.ts";
import { ENTRY_TYPES, PERIODS } from "../../shared/kinds.ts";
import { MAX_TITLE } from "../../shared/limits.ts";
import { fromMinor, fromMl, round } from "../../shared/units.ts";
import { findCar, mustCar } from "../actions/cars.ts";
import { pickedRange } from "../actions/dates.ts";
import { statsOf, summaryOf } from "../actions/overview.ts";
import { mustEntry } from "../actions/records.ts";
import { reminderStates } from "../actions/reminders.ts";
import { tireStates } from "../actions/tire-states.ts";
import type { Car, Entry } from "../model.ts";
import {
  carView,
  carViews,
  entryView,
  reminderView,
  summaryView,
  tireSetView,
} from "../present.ts";
import type { Services } from "../services.ts";
import { LABELS } from "./labels.ts";

const MAX_NOTES = 2000;

const OfCar = z.object({ car: CarRef.optional() });

const RecordsInput = z.object({
  car: CarRef.optional(),
  type: z.enum(ENTRY_TYPES).optional(),
  from: Day.optional(),
  to: Day.optional(),
  query: z
    .string()
    .trim()
    .max(MAX_TITLE)
    .optional()
    .describe("Words of a title, line, place or note"),
  limit: z.number().int().min(1).max(100).optional(),
});

/** a record as the model reads it: no empty fields */
const line = (entry: Entry, run: ToolRunContext) => {
  const { carId: _, source: __, ...view } = entryView(entry, run);
  return Object.fromEntries(
    Object.entries(view).filter(
      ([, value]) => value !== null && !(Array.isArray(value) && value.length === 0),
    ),
  );
};

const lookup = <Input extends z.ZodType>(
  name: string,
  label: (typeof LABELS)[keyof typeof LABELS],
  description: string,
  input: Input,
  run: (input: z.output<Input>, ctx: ToolRunContext) => Promise<unknown>,
): ToolDefinition =>
  defineTool({
    name,
    label,
    description,
    kind: "read",
    lookup: true,
    input,
    run: ({ input: given, ctx }) => run(given, ctx),
  });

const money = (values: Partial<Record<string, number>>) =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, fromMinor(value ?? 0)]));

const tenth = (value: number | null): number | null => (value === null ? null : round(value, 1));

export function readTools(services: Services): ToolDefinition[] {
  const reminders = async (run: ToolRunContext, car: Car) => {
    const summary = await summaryOf(services, run, car);
    const states = await reminderStates(services, run, car, summary.kmPerDay);
    return { summary, states: states.map((state) => reminderView(state, run)) };
  };

  return [
    lookup(
      "car.overview",
      LABELS.overview,
      "The garage and how the current car (or the named one) stands: odometer, spending of the month, consumption, fuel left in the tank, what maintenance is due and the notes remembered about the cars. Start here",
      OfCar,
      async ({ car: ref }, ctx) => {
        const cars = await services.cars.list(ctx.userId);
        const brief = (await carViews(services, ctx.userId, cars)).map((car) => ({
          id: car.id,
          name: car.name,
          plate: car.plate,
          current: car.isCurrent,
          archived: car.archived,
          odometer: car.odometer,
        }));
        if (cars.length === 0) return { cars: brief };
        const car = await findCar(services, ctx.userId, ref);
        const { summary, states } = await reminders(ctx, car);
        const notes = await services.ctx.memory.read(ctx.userId);
        return {
          cars: brief,
          car: await carView(services, ctx.userId, car),
          summary: summaryView(summary),
          due: states.filter((item) => item.active && item.state !== "ok"),
          ...(notes && { notes: notes.slice(0, MAX_NOTES) }),
        };
      },
    ),
    lookup(
      "car.records",
      LABELS.records,
      "Records of the journal of a car, the newest first, with how many match and their total cost",
      RecordsInput,
      async (input, ctx) => {
        const car = await findCar(services, ctx.userId, input.car);
        const filter = {
          carId: car.id,
          type: input.type,
          ...pickedRange(input, ctx.timeZone),
          query: input.query || undefined,
        };
        const [totals, entries] = await Promise.all([
          services.entries.totals(ctx.userId, filter),
          services.entries.list(ctx.userId, filter, input.limit ?? 20),
        ]);
        return {
          car: car.name,
          currency: car.currency,
          total: totals.count,
          cost: fromMinor(totals.cost),
          records: entries.map((entry) => line(entry, ctx)),
        };
      },
    ),
    lookup(
      "car.record",
      LABELS.record,
      "One record in full with the files attached to it",
      RecordIdInput,
      async ({ id }, ctx) => {
        const entry = await mustEntry(services, ctx.userId, id);
        const car = await mustCar(services, ctx.userId, entry.carId);
        const files = await services.files.ofEntry(ctx.userId, entry.id);
        return {
          car: car.name,
          currency: car.currency,
          ...line(entry, ctx),
          files: files.map((file) => file.name),
        };
      },
    ),
    lookup(
      "car.stats",
      LABELS.stats,
      "Spending of a car for a period by type and category, fuel, distance, cost of a kilometre, consumption (by full tanks) and the filling stations compared. Never compute these yourself from the records",
      z.object({ car: CarRef.optional(), period: z.enum(PERIODS).optional() }),
      async (input, ctx) => {
        const car = await findCar(services, ctx.userId, input.car);
        const period = input.period ?? "month";
        const stats = await statsOf(services, ctx, car, period);
        return {
          car: car.name,
          currency: car.currency,
          period,
          records: stats.count,
          total: fromMinor(stats.total),
          byType: money(stats.byType),
          byCategory: money(stats.byCategory),
          fuel: {
            fills: stats.fuel.fills,
            liters: fromMl(stats.fuel.volumeMl),
            cost: fromMinor(stats.fuel.cost),
            pricePerLiter:
              stats.fuel.pricePerLiter === null ? null : fromMinor(stats.fuel.pricePerLiter),
          },
          distanceKm: stats.distanceKm,
          costPerKm: stats.costPerKm === null ? null : fromMinor(stats.costPerKm),
          consumption: {
            period: tenth(stats.periodConsumption),
            allTime: tenth(stats.consumption.average),
            lastTank: tenth(stats.consumption.last),
          },
          stations: stats.stations.map((station) => ({
            name: station.name,
            fills: station.fills,
            liters: fromMl(station.volumeMl),
            pricePerLiter: station.pricePerLiter === null ? null : fromMinor(station.pricePerLiter),
            consumption: tenth(station.litersPer100),
          })),
          months: stats.months.slice(-12).map((month) => ({
            month: month.key,
            total: fromMinor(month.total),
            distanceKm: month.distanceKm,
          })),
        };
      },
    ),
    lookup(
      "car.tires",
      LABELS.tires,
      "Tyre sets of a car: which is on, distance on each, estimated condition and what is worth a look",
      OfCar,
      async ({ car: ref }, ctx) => {
        const car = await findCar(services, ctx.userId, ref);
        const states = await tireStates(services, ctx, car);
        return { car: car.name, sets: states.map((state) => tireSetView(state, ctx)) };
      },
    ),
    lookup(
      "car.reminders",
      LABELS.reminders,
      "Maintenance reminders of a car with what is left of each, and its maintenance schedule",
      OfCar,
      async ({ car: ref }, ctx) => {
        const car = await findCar(services, ctx.userId, ref);
        const { summary, states } = await reminders(ctx, car);
        return {
          car: car.name,
          odometer: summary.odometer,
          reminders: states,
          schedule: await services.schedule.list(ctx.userId, car.id),
        };
      },
    ),
  ];
}
