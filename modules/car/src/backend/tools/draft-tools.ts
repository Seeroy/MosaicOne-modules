import {
  defineTool,
  type ToolDefinition,
  type ToolLabel,
  type ToolRunContext,
  utcToLocal,
} from "@mosaic/sdk";
import type { z } from "zod";
import { completeFuel } from "../../domain/fuel-sums.ts";
import {
  CarFields,
  ExpenseFields,
  FuelFields,
  MileageFields,
  RepairFields,
  ScheduleFields,
  TireSwapFields,
  TireWorkFields,
} from "../../shared/input.ts";
import { findCar, mustBeOwned } from "../actions/cars.ts";
import { lookAt, warningText } from "../actions/look.ts";
import { planRecord, type RecordFields } from "../actions/plan.ts";
import { satisfiedBy } from "../actions/maintenance.ts";
import { keepReceipts } from "../actions/receipts.ts";
import { planSwap } from "../actions/tires.ts";
import { ENTITY } from "../entities/names.ts";
import type { Services } from "../services.ts";
import { jsonOf } from "./json.ts";
import { LABELS } from "./labels.ts";

const RECEIPTS =
  "Photos or a PDF of a receipt the owner sent with this message are attached to the record by themselves";
const DRAFT = "The owner gets a draft and saves it; nothing is recorded before that";

const draft = <Input extends z.ZodType>(
  name: string,
  label: ToolLabel,
  description: string,
  input: Input,
  run: (input: z.output<Input>, ctx: ToolRunContext) => Promise<unknown>,
): ToolDefinition =>
  defineTool({
    name,
    label,
    description: `${description}. ${DRAFT}`,
    kind: "read",
    input,
    run: ({ input: given, ctx }) => run(given, ctx),
  });

export function draftTools(services: Services): ToolDefinition[] {
  const propose = async (run: ToolRunContext, entity: string, payload: unknown) => {
    const made = await services.ctx.drafts.create({
      userId: run.userId,
      entity,
      payload: jsonOf(payload),
    });
    return { draftId: made.id, recorded: false };
  };

  /** fills in what follows from the rest, keeps the receipts and puts the record before the owner */
  const offer = async (run: ToolRunContext, entity: string, input: RecordFields) => {
    const filled: RecordFields = input.type === "fuel" ? completeFuel(input) : input;
    const planned = await planRecord(services, services, run, filled, "chat");
    const look = await lookAt(services, run.userId, planned.car, planned.fields);
    // only now: a refused record would leave files that nothing holds
    const receipts = input.type === "mileage" ? null : await keepReceipts(services, run, input);
    const { type: _, ...payload } = {
      ...filled,
      ...receipts?.ids,
      car: planned.car.name,
      // pinned now: a draft saved tomorrow is still about today
      date: utcToLocal(planned.fields.at, run.timeZone),
    };
    const completes = await satisfiedBy(services, run, {
      ...planned.fields,
      items: planned.items,
    });
    return {
      ...(await propose(run, entity, payload)),
      offered: payload,
      ...(completes.length > 0 && {
        completesReminders: completes.map((reminder) => reminder.title),
      }),
      duplicate: look.duplicate && {
        id: look.duplicate.id,
        date: utcToLocal(look.duplicate.at, run.timeZone),
      },
      warnings: look.warnings.map((warning) => warningText(warning, run.locale)),
      ...(receipts?.refused && { receiptNotAttached: true }),
    };
  };

  return [
    draft(
      "car.add_fuel",
      LABELS.fuel,
      `Record a fill-up: \`заправил 40 литров на 2400, пробег 51200\`. Needs the odometer and two of liters, pricePerLiter and cost. Read a photo of a receipt or of the dashboard yourself and pass the numbers. ${RECEIPTS}`,
      FuelFields,
      (input, ctx) => offer(ctx, ENTITY.fuel, { type: "fuel", ...input }),
    ),
    draft(
      "car.add_repair",
      LABELS.repair,
      `Record a repair or maintenance with the lines of the work order: works and parts with quantity and price. Needs a title or items, and cost unless every item has a unitPrice. ${RECEIPTS}`,
      RepairFields,
      (input, ctx) => offer(ctx, ENTITY.repair, { type: "repair", ...input }),
    ),
    draft(
      "car.add_expense",
      LABELS.expense,
      `Record another spending on the car: wash, parking, fine, tax, toll, accessories. Needs category and cost. ${RECEIPTS}`,
      ExpenseFields,
      (input, ctx) => offer(ctx, ENTITY.expense, { type: "expense", ...input }),
    ),
    draft(
      "car.add_mileage",
      LABELS.mileage,
      "Record the odometer alone: `пробег 52000`",
      MileageFields,
      (input, ctx) => offer(ctx, ENTITY.mileage, { type: "mileage", ...input }),
    ),
    draft(
      "car.add_tire_work",
      LABELS.tireWork,
      `Record work at a tyre shop that does not change one set for another: balancing, repair, storage, purchase. ${RECEIPTS}`,
      TireWorkFields,
      (input, ctx) => offer(ctx, ENTITY.tireWork, { type: "tires", ...input }),
    ),
    draft(
      "car.add_tire_swap",
      LABELS.tireSwap,
      "Record that another set of tyres was put on: `переобулся в зиму, пробег 52000, 3000 за шиномонтаж`. Needs the odometer and setId from car.tires, or the season of a new set. The set that was on goes to storage",
      TireSwapFields,
      async (input, ctx) => {
        const planned = await planSwap(services, services, ctx, input);
        const payload = {
          ...input,
          car: planned.car.name,
          date: utcToLocal(planned.at, ctx.timeZone),
          ...(planned.set && { setId: planned.set.id }),
        };
        return { ...(await propose(ctx, ENTITY.tireSwap, payload)), offered: payload };
      },
    ),
    draft(
      "car.save_car",
      LABELS.car,
      "Add a car, or change one named in car. A photo of the registration certificate or of the plate may be read for the fields. A car that was sold goes to car.archive",
      CarFields,
      async (input, ctx) => {
        if (input.car !== undefined) await findCar(services, ctx.userId, input.car);
        return { ...(await propose(ctx, ENTITY.car, input)), offered: input };
      },
    ),
    draft(
      "car.save_schedule",
      LABELS.schedule,
      "Set the maintenance schedule of a car: pass every line, the old schedule is replaced. Take intervals from what the owner says or from a source you name, never invent them",
      ScheduleFields,
      async (input, ctx) => {
        const car = mustBeOwned(await findCar(services, ctx.userId, input.car));
        const payload = { ...input, car: car.name };
        return { ...(await propose(ctx, ENTITY.schedule, payload)), offered: payload };
      },
    ),
  ];
}
