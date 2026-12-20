import { type OwnerContext, todayIn, uuidsOf } from "@mosaic/sdk";
import { CarError } from "../errors.ts";
import type { ArchiveInput, CarChange } from "../../shared/input.ts";
import { MAX_CARS, MAX_NAME } from "../../shared/limits.ts";
import { toMinor } from "../../shared/units.ts";
import type { Car, CarFacts, CarState } from "../model.ts";
import type { Services } from "../services.ts";
import type { Stores } from "../stores/index.ts";
import { mustDay } from "./dates.ts";
import { given, same } from "./values.ts";

/** a car by id or by name, the current one when nothing is said */
export async function findCar(
  stores: Pick<Stores, "cars">,
  userId: string,
  ref?: string,
): Promise<Car> {
  const cars = await stores.cars.list(userId);
  if (ref === undefined) {
    const current = cars.find((car) => car.isCurrent);
    if (current) return current;
    throw new CarError("CAR_NO_CAR", "there is no current car, add one with car.save_car");
  }
  const found = cars.find((car) => car.id === ref) ?? cars.find((car) => same(car.name, ref));
  if (found) return found;
  const names = cars.map((car) => car.name).join(", ") || "none";
  throw new CarError("CAR_UNKNOWN_CAR", `no car ${ref}, the garage has: ${names}`);
}

export async function mustCar(
  stores: Pick<Stores, "cars">,
  userId: string,
  id: string,
): Promise<Car> {
  const [valid] = uuidsOf([id]);
  const car = valid ? await stores.cars.byId(userId, valid) : null;
  if (!car) throw new CarError("CAR_NOT_FOUND", `no car with the id ${id}`);
  return car;
}

/** a car in the garage takes records, one that left it only keeps them */
export function mustBeOwned(car: Car): Car {
  if (car.archivedAt === null) return car;
  throw new CarError("CAR_ARCHIVED", `${car.name} is in the archive, restore it to add records`);
}

/** the odometer of a car now, or as it was before a moment */
export const odometerOf = async (
  stores: Pick<Stores, "entries">,
  userId: string,
  car: Car,
  before?: Date,
): Promise<number | null> =>
  (await stores.entries.odometerBefore(userId, car.id, before)) ??
  (car.initialOdometer > 0 ? car.initialOdometer : null);

export const normalizePlate = (value: string): string => value.toUpperCase().replace(/[\s-]/g, "");

function freeName(wanted: string, cars: ReadonlyArray<{ name: string }>): string {
  const taken = (name: string): boolean => cars.some((car) => same(car.name, name));
  if (!taken(wanted)) return wanted;
  const numbered = (index: number): string =>
    `${wanted.slice(0, MAX_NAME - ` ${index}`.length)} ${index}`;
  let index = 2;
  while (taken(numbered(index))) index += 1;
  return numbered(index);
}

/** what the car would be after the fields: whatever they leave out stays as it is */
export function factsOf(fields: CarChange, before: CarFacts | null, fallback: string): CarFacts {
  const made = [fields.make, fields.model].filter(Boolean).join(" ");
  return {
    name: fields.name ?? before?.name ?? (made || fallback).slice(0, MAX_NAME),
    make: given<string | null>(fields.make, before?.make ?? null),
    model: given<string | null>(fields.model, before?.model ?? null),
    year: given<number | null>(fields.year, before?.year ?? null),
    color: given<string | null>(fields.color, before?.color ?? null),
    plate: given<string | null>(
      fields.plate && normalizePlate(fields.plate),
      before?.plate ?? null,
    ),
    bodyType: given<CarFacts["bodyType"]>(fields.bodyType, before?.bodyType ?? null),
    engineCc: given<number | null>(
      fields.engineVolume && Math.round(fields.engineVolume * 1000),
      before?.engineCc ?? null,
    ),
    powerHp: given<number | null>(fields.powerHp, before?.powerHp ?? null),
    fuelType: fields.fuelType ?? before?.fuelType ?? "petrol",
    tankLiters: given<number | null>(fields.tankLiters, before?.tankLiters ?? null),
    initialOdometer: fields.odometer ?? before?.initialOdometer ?? 0,
    currency: fields.currency ?? before?.currency ?? "RUB",
  };
}

/** adds a car or changes the one the fields name; the first car becomes the current one */
export async function saveCar(
  stores: Stores,
  who: OwnerContext,
  fields: CarChange,
  fallback: string,
): Promise<{ id: string; updated: boolean }> {
  const cars = await stores.cars.list(who.userId);
  if (fields.car !== undefined) {
    const before = await findCar(stores, who.userId, fields.car);
    const facts = factsOf(fields, before, fallback);
    const others = cars.filter((car) => car.id !== before.id);
    if (others.some((car) => same(car.name, facts.name))) {
      throw new CarError("CAR_NAME_TAKEN", `another car is already called ${facts.name}`);
    }
    await stores.cars.update(who.userId, before.id, facts);
    return { id: before.id, updated: true };
  }
  if (cars.length >= MAX_CARS) {
    throw new CarError("CAR_LIMIT_REACHED", `at most ${MAX_CARS} cars`);
  }
  const facts = factsOf(fields, null, fallback);
  const id = await stores.cars.insert(who.userId, { ...facts, name: freeName(facts.name, cars) });
  if (!cars.some((car) => car.isCurrent)) await stores.cars.makeCurrent(who.userId, id);
  return { id, updated: false };
}

export const stateOf = (car: Car): CarState => ({
  isCurrent: car.isCurrent,
  archivedAt: car.archivedAt,
  soldOn: car.soldOn,
  soldOdometer: car.soldOdometer,
  soldPrice: car.soldPrice,
  archiveNote: car.archiveNote,
});

/** makes the wanted car current; one that has left the garage gives way to another */
export async function settleCurrent(
  stores: Stores,
  userId: string,
  wanted: string | null,
): Promise<void> {
  const cars = (await stores.cars.list(userId)).filter((car) => car.archivedAt === null);
  const next =
    cars.find((car) => car.id === wanted) ?? cars.find((car) => car.isCurrent) ?? cars[0];
  await stores.cars.makeCurrent(userId, next?.id ?? null);
}

/** "sold, in the archive": the journal stays, the garage moves on */
export async function archiveCar(
  services: Services,
  who: OwnerContext,
  input: ArchiveInput,
): Promise<{ id: string; before: CarState; previous: string | null }> {
  const car = mustBeOwned(await findCar(services, who.userId, input.car));
  const soldOn = input.soldOn ? mustDay(input.soldOn) : null;
  const previous = (await services.cars.list(who.userId)).find((item) => item.isCurrent);
  await services.atomic(async (stores) => {
    await stores.cars.setState(who.userId, car.id, {
      isCurrent: false,
      archivedAt: services.now(),
      soldOn,
      soldOdometer:
        input.soldOdometer ?? (soldOn ? await odometerOf(stores, who.userId, car) : null),
      soldPrice: input.soldPrice === undefined ? null : toMinor(input.soldPrice),
      archiveNote: input.note || null,
    });
    if (car.isCurrent) await settleCurrent(stores, who.userId, null);
  });
  return { id: car.id, before: stateOf(car), previous: previous?.id ?? null };
}

export async function restoreCar(
  services: Services,
  who: OwnerContext,
  ref: string,
): Promise<{ id: string; before: CarState; previous: string | null }> {
  const car = await findCar(services, who.userId, ref);
  const previous = (await services.cars.list(who.userId)).find((item) => item.isCurrent);
  const done = { id: car.id, before: stateOf(car), previous: previous?.id ?? null };
  // a car that never left the garage stays as it is, the current one above all
  if (car.archivedAt === null) return done;
  await services.atomic(async (stores) => {
    await stores.cars.setState(who.userId, car.id, {
      isCurrent: false,
      archivedAt: null,
      soldOn: null,
      soldOdometer: null,
      soldPrice: null,
      archiveNote: null,
    });
    if (!previous) await stores.cars.makeCurrent(who.userId, car.id);
  });
  return done;
}

/** puts a car back as it was before the archive was touched */
export async function putState(
  services: Services,
  userId: string,
  done: { id: string; before: CarState; previous: string | null },
): Promise<void> {
  await services.atomic(async (stores) => {
    await stores.cars.setState(userId, done.id, { ...done.before, isCurrent: false });
    await settleCurrent(stores, userId, done.previous);
  });
}

export async function selectCar(
  services: Services,
  who: OwnerContext,
  ref: string,
): Promise<{ id: string; previous: string | null }> {
  const car = mustBeOwned(await findCar(services, who.userId, ref));
  const previous = (await services.cars.list(who.userId)).find((item) => item.isCurrent);
  await services.atomic((stores) => stores.cars.makeCurrent(who.userId, car.id));
  return { id: car.id, previous: previous?.id ?? null };
}

/** the car, its journal, tyres and policies go for good */
export async function removeCar(services: Services, userId: string, id: string): Promise<void> {
  const car = await mustCar(services, userId, id);
  const files = await services.files.ofCar(userId, car.id);
  await services.atomic(async (stores) => {
    await stores.cars.remove(userId, car.id);
    if (car.isCurrent) await settleCurrent(stores, userId, null);
  });
  for (const file of files) await letGo(services, userId, file.artifactId, file.origin);
}

/** a file of a chat that nothing holds any more is given up, it stays in the owner's library */
export async function letGo(
  services: Services,
  userId: string,
  artifactId: string,
  origin: string,
): Promise<void> {
  if (origin !== "chat" || (await services.files.holds(userId, artifactId))) return;
  try {
    await services.ctx.attachments.release(userId, artifactId);
  } catch (error: unknown) {
    services.ctx.logger.warn("a file was not released", { error: String(error) });
  }
}

export const todayOf = (services: Pick<Services, "now">, who: OwnerContext): string =>
  todayIn(who.timeZone, services.now());
