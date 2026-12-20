import { defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { DriverInput, IdInput, PayoutInput, PolicyFields } from "../../shared/insurance-input.ts";
import { CarRef } from "../../shared/input.ts";
import { findCar, letGo, mustCar, todayOf } from "../actions/cars.ts";
import { addPayout, mustDriver, saveDriver, undoDriver } from "../actions/drivers.ts";
import { insuranceOf } from "../actions/insurance-view.ts";
import { mustPolicy, planPolicy } from "../actions/policies.ts";
import { CarError } from "../errors.ts";
import { ENTITY } from "../entities/names.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { jsonOf } from "./json.ts";
import { LABELS } from "./labels.ts";
import { removeFactory } from "./remove-factory.ts";
import { DriverSnapshot, PayoutSnapshot } from "./snapshots.ts";
import { writeFactory } from "./write-factory.ts";

const readTool = (services: Services): ToolDefinition =>
  defineTool({
    name: "car.insurance",
    label: LABELS.insurance,
    description:
      "OSAGO and KASKO of a car with the days left, the drivers with their bonus-malus class now and from 1 April, the payouts and what renewing OSAGO would cost",
    kind: "read",
    lookup: true,
    input: z.object({ car: CarRef.optional() }),
    run: async ({ input, ctx }) =>
      insuranceOf(services, ctx, await findCar(services, ctx.userId, input.car)),
  });

const policyTool = (services: Services): ToolDefinition =>
  defineTool({
    name: "car.add_policy",
    label: LABELS.policy,
    description:
      "Record an insurance policy, OSAGO or KASKO, or change the one with the id. A photo or a PDF of the policy may be read for the fields. Pass all drivers of the policy, or unlimitedDrivers. The premium is recorded as a spending. The owner gets a draft and saves it; nothing is recorded before that",
    kind: "read",
    input: PolicyFields,
    run: async ({ input, ctx }) => {
      const { car, fields } = await planPolicy(services, ctx, input);
      const payload = { ...input, car: car.name, startsOn: fields.startsOn, endsOn: fields.endsOn };
      const draft = await services.ctx.drafts.create({
        userId: ctx.userId,
        entity: ENTITY.policy,
        payload: jsonOf(payload),
      });
      return { draftId: draft.id, recorded: false, offered: payload };
    },
  });

function writes(services: Services): ToolDefinition[] {
  const write = writeFactory(services);
  return [
    write({
      name: "car.save_driver",
      label: LABELS.driver,
      description:
        "Add a driver or change the one with the id or the same name: birth date, day of the first licence, bonus-malus class",
      input: DriverInput,
      snapshot: DriverSnapshot,
      about: async ({ name, id }, ctx) =>
        name ?? (id ? (await mustDriver(services, ctx.userId, id)).name : ""),
      run: (input, ctx) =>
        services.atomic((stores) => saveDriver(stores, todayOf(services, ctx), ctx.userId, input)),
      back: (done, ctx) => undoDriver(services, ctx.userId, done),
      answer: async (done) => ({ driverId: done.id }),
    }),
    write({
      name: "car.add_payout",
      label: LABELS.payout,
      description:
        "Record a payout of an insurer: one the driver caused lowers their bonus-malus class from the next 1 April",
      input: PayoutInput,
      snapshot: PayoutSnapshot,
      about: async ({ driver }) => driver,
      run: (input, ctx) => addPayout(services, ctx, input),
      back: (done, ctx) => services.payouts.remove(ctx.userId, done.id),
      answer: async (done) => ({ payoutId: done.id }),
    }),
  ];
}

function removals(services: Services): ToolDefinition[] {
  const remove = removeFactory(services);
  const mustPayout = async (userId: string, id: string) => {
    const payout = await services.payouts.byId(userId, id);
    if (!payout) throw new CarError("CAR_NOT_FOUND", `no payout with the id ${id}`);
    return payout;
  };
  return [
    remove(
      "car.remove_policy",
      LABELS.removePolicy,
      "Delete an insurance policy with the spending of its premium for good",
      IdInput,
      async ({ id }, ctx) => {
        const policy = await mustPolicy(services, ctx.userId, id);
        const car = await mustCar(services, ctx.userId, policy.carId);
        const t = wordsOf(ctx.locale);
        return t("confirm.policy", {
          what: [t(`policyKinds.${policy.kind}`), policy.insurer].filter(Boolean).join(", "),
          car: car.name,
        });
      },
      async ({ id }, ctx) => {
        await mustPolicy(services, ctx.userId, id);
        const files = await services.files.ofPolicy(ctx.userId, id);
        await services.policies.remove(ctx.userId, id);
        for (const file of files) await letGo(services, ctx.userId, file.artifactId, file.origin);
      },
    ),
    remove(
      "car.remove_driver",
      LABELS.removeDriver,
      "Delete a driver with their payouts",
      IdInput,
      async ({ id }, ctx) =>
        wordsOf(ctx.locale)("confirm.driver", {
          name: (await mustDriver(services, ctx.userId, id)).name,
        }),
      async ({ id }, ctx) => {
        await mustDriver(services, ctx.userId, id);
        await services.drivers.remove(ctx.userId, id);
      },
    ),
    remove(
      "car.remove_payout",
      LABELS.removePayout,
      "Delete a payout entered by mistake",
      IdInput,
      async ({ id }, ctx) => {
        const payout = await mustPayout(ctx.userId, id);
        return wordsOf(ctx.locale)("confirm.payout", { date: payout.paidOn });
      },
      async ({ id }, ctx) => {
        await mustPayout(ctx.userId, id);
        await services.payouts.remove(ctx.userId, id);
      },
    ),
  ];
}

export const insuranceTools = (services: Services): ToolDefinition[] => [
  readTool(services),
  policyTool(services),
  ...writes(services),
  ...removals(services),
];
