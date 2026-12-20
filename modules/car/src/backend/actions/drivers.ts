import { type OwnerContext, uuidsOf } from "@mosaic/sdk";
import { kbmClassByValue, kbmPeriodYear } from "../../domain/osago/calc.ts";
import type { KbmClass } from "../../domain/osago/tariffs.ts";
import { CarError } from "../errors.ts";
import type { DriverInput, PayoutInput, PolicyDriver } from "../../shared/insurance-input.ts";
import { MAX_DRIVERS, MAX_PAYOUTS } from "../../shared/limits.ts";
import { toMinor } from "../../shared/units.ts";
import type { Driver, DriverFields } from "../model.ts";
import type { Services } from "../services.ts";
import type { Stores } from "../stores/index.ts";
import { findCar, todayOf } from "./cars.ts";
import { mustDay } from "./dates.ts";
import { given, same } from "./values.ts";

/** a driver by id or by the name the owner calls them */
async function findDriver(stores: Stores, userId: string, ref: string): Promise<Driver> {
  const drivers = await stores.drivers.list(userId);
  const found =
    drivers.find((driver) => driver.id === ref) ?? drivers.find((driver) => same(driver.name, ref));
  if (found) return found;
  const names = drivers.map((driver) => driver.name).join(", ") || "none";
  throw new CarError("CAR_DRIVER_UNKNOWN", `no driver ${ref}, there are: ${names}`);
}

export async function mustDriver(stores: Stores, userId: string, id: string): Promise<Driver> {
  const [valid] = uuidsOf([id]);
  const driver = valid ? await stores.drivers.byId(userId, valid) : null;
  if (!driver) throw new CarError("CAR_NOT_FOUND", `no driver with the id ${id}`);
  return driver;
}

function namedClass(input: PolicyDriver | DriverInput): KbmClass | null {
  if (input.kbmClass) return input.kbmClass;
  if (input.kbm === undefined) return null;
  const found = kbmClassByValue(input.kbm);
  if (!found) throw new CarError("CAR_MISSING_VALUE", `no bonus-malus class has ${input.kbm}`);
  return found;
}

export interface DriverChange {
  id: string;
  before: DriverFields | null;
}

function fieldsOf(driver: Driver): DriverFields {
  const { id: _, ...fields } = driver;
  return fields;
}

/** adds a driver or changes the one with the id or the name; what is left out stays */
export async function saveDriver(
  stores: Stores,
  today: string,
  userId: string,
  input: DriverInput | PolicyDriver,
): Promise<DriverChange> {
  const drivers = await stores.drivers.list(userId);
  const id = "id" in input ? input.id : undefined;
  const before = id
    ? await mustDriver(stores, userId, id)
    : (drivers.find((driver) => input.name && same(driver.name, input.name)) ?? null);
  const name = input.name ?? before?.name;
  if (!name) throw new CarError("CAR_MISSING_VALUE", "ask for the name of the driver");
  if (drivers.some((driver) => driver.id !== before?.id && same(driver.name, name))) {
    throw new CarError("CAR_NAME_TAKEN", `another driver is already called ${name}`);
  }
  const kbmClass = namedClass(input);
  const fields: DriverFields = {
    name,
    birthDate: given<string | null>(input.birthDate, before?.birthDate ?? null),
    licenseSince: given<string | null>(input.licenseSince, before?.licenseSince ?? null),
    kbmClass: kbmClass ?? before?.kbmClass ?? null,
    kbmPeriodYear: kbmClass ? kbmPeriodYear(today) : (before?.kbmPeriodYear ?? null),
    isOwner: input.isOwner ?? before?.isOwner ?? false,
  };
  for (const day of [fields.birthDate, fields.licenseSince]) if (day) mustDay(day);
  if (before) {
    await stores.drivers.update(userId, before.id, fields);
    return { id: before.id, before: fieldsOf(before) };
  }
  if (drivers.length >= MAX_DRIVERS) {
    throw new CarError("CAR_LIMIT_REACHED", `at most ${MAX_DRIVERS} drivers`);
  }
  return { id: await stores.drivers.insert(userId, fields), before: null };
}

export async function undoDriver(
  services: Services,
  userId: string,
  done: DriverChange,
): Promise<void> {
  if (done.before) await services.drivers.update(userId, done.id, done.before);
  else await services.drivers.remove(userId, done.id);
}

export async function addPayout(
  services: Services,
  who: OwnerContext,
  input: PayoutInput,
): Promise<{ id: string }> {
  const driver = await findDriver(services, who.userId, input.driver);
  const car = input.car === undefined ? null : await findCar(services, who.userId, input.car);
  const paidOn = mustDay(input.date);
  if (paidOn > todayOf(services, who)) {
    throw new CarError("CAR_BAD_DATE", "a payout cannot be in the future");
  }
  if ((await services.payouts.list(who.userId)).length >= MAX_PAYOUTS) {
    throw new CarError("CAR_LIMIT_REACHED", `at most ${MAX_PAYOUTS} payouts`);
  }
  const id = await services.payouts.insert(who.userId, {
    driverId: driver.id,
    carId: car?.id ?? null,
    policyId: null,
    paidOn,
    amount: input.amount === undefined ? null : toMinor(input.amount),
    atFault: input.atFault ?? true,
    note: input.note || null,
  });
  return { id };
}
