import { type OwnerContext, utcToLocal } from "@mosaic/sdk";
import type { z } from "zod";
import type {
  CarData,
  CheckData,
  EntryDetail,
  GarageData,
  TiresData,
} from "../../shared/contract.ts";
import type { RecordBody } from "../../shared/input.ts";
import {
  carView,
  carViews,
  entryView,
  fileView,
  reminderView,
  summaryView,
  tireSetView,
} from "../present.ts";
import type { Services } from "../services.ts";
import { mustCar } from "./cars.ts";
import { lookAt, warningText } from "./look.ts";
import { summaryOf } from "./overview.ts";
import { planRecord } from "./plan.ts";
import { mustEntry, writeRecord } from "./records.ts";
import { reminderStates } from "./reminders.ts";
import { scheduleViews } from "./schedule.ts";
import { tireStates } from "./tire-states.ts";

export async function garage(services: Services, owner: OwnerContext): Promise<GarageData> {
  return { cars: await carViews(services, owner.userId, await services.cars.list(owner.userId)) };
}

export async function carScreen(
  services: Services,
  owner: OwnerContext,
  id: string,
): Promise<z.input<typeof CarData>> {
  const car = await mustCar(services, owner.userId, id);
  const summary = await summaryOf(services, owner, car);
  const states = await reminderStates(services, owner, car, summary.kmPerDay);
  return {
    car: await carView(services, owner.userId, car),
    summary: summaryView(summary),
    reminders: states.map((state) => reminderView(state, owner)),
    schedule: await scheduleViews(services, owner, car),
  };
}

/** the car a screen asks about: the named, else the current, else any the garage has */
export async function shownCar(services: Services, userId: string, ref: string | undefined) {
  if (ref !== undefined) return mustCar(services, userId, ref);
  const cars = await services.cars.list(userId);
  return cars[0] ?? null;
}

export async function recordDetail(
  services: Services,
  owner: OwnerContext,
  id: string,
): Promise<EntryDetail> {
  const entry = await mustEntry(services, owner.userId, id);
  const car = await mustCar(services, owner.userId, entry.carId);
  const files = await services.files.ofEntry(owner.userId, entry.id);
  return { entry: entryView(entry, owner), currency: car.currency, files: files.map(fileView) };
}

export async function tiresScreen(
  services: Services,
  owner: OwnerContext,
  ref: string | undefined,
): Promise<TiresData> {
  const car = await shownCar(services, owner.userId, ref);
  if (!car) return { car: null, sets: [] };
  const states = await tireStates(services, owner, car);
  return {
    car: await carView(services, owner.userId, car),
    sets: states.map((state) => tireSetView(state, owner)),
  };
}

export async function checkRecord(
  services: Services,
  owner: OwnerContext,
  record: RecordBody,
  id: string | undefined,
): Promise<CheckData> {
  const planned = await planRecord(services, services, owner, record, "manual");
  const look = await lookAt(services, owner.userId, planned.car, planned.fields, id);
  return {
    duplicate: look.duplicate && {
      id: look.duplicate.id,
      date: utcToLocal(look.duplicate.at, owner.timeZone),
    },
    warnings: look.warnings.map((warning) => warningText(warning, owner.locale)),
  };
}

/** a record a form of the screens saves */
export async function addRecord(
  services: Services,
  owner: OwnerContext,
  record: RecordBody,
): Promise<{ id: string }> {
  const planned = await planRecord(services, services, owner, record, "manual");
  // a form attaches its files afterwards, through the upload route
  const id = await services.atomic((stores) =>
    writeRecord(services, stores, owner, { ...planned, receipts: [] }),
  );
  return { id };
}
