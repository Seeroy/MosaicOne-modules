import { type OwnerContext, uuidsOf } from "@mosaic/sdk";
import { completeFuel, type FuelSums } from "../../domain/fuel-sums.ts";
import { CarError } from "../errors.ts";
import type { ChangeInput } from "../../shared/input.ts";
import { MAX_ENTRIES_PER_CAR } from "../../shared/limits.ts";
import { fromMinor, fromMl, toMl } from "../../shared/units.ts";
import type { Entry } from "../model.ts";
import type { Services } from "../services.ts";
import type { Stores } from "../stores/index.ts";
import { letGo } from "./cars.ts";
import { completeBy } from "./maintenance.ts";
import { mustMoment } from "./dates.ts";
import { itemsOf, type Planned } from "./plan.ts";
import { receiptFiles } from "./receipts.ts";
import { given, minorOr } from "./values.ts";

export async function mustEntry(
  stores: Pick<Stores, "entries">,
  userId: string,
  id: string,
): Promise<Entry> {
  const [valid] = uuidsOf([id]);
  const entry = valid ? await stores.entries.byId(userId, valid) : null;
  if (!entry) throw new CarError("CAR_NOT_FOUND", `no record with the id ${id}`);
  return entry;
}

/** writes a planned record with the files kept for it */
export async function writeRecord(
  services: Services,
  stores: Stores,
  who: OwnerContext,
  planned: Planned,
): Promise<string> {
  const { count } = await stores.entries.totals(who.userId, { carId: planned.car.id });
  if (count >= MAX_ENTRIES_PER_CAR) {
    throw new CarError("CAR_LIMIT_REACHED", `at most ${MAX_ENTRIES_PER_CAR} records of a car`);
  }
  const id = await stores.entries.insert(who.userId, planned.fields, planned.items);
  await completeBy(stores, who, { ...planned.fields, items: planned.items });
  for (const file of await receiptFiles(services, who.userId, planned.receipts)) {
    await stores.files.add(who.userId, {
      carId: planned.car.id,
      entryId: id,
      role: "receipt",
      artifactId: file.id,
      origin: "chat",
      name: file.name,
      mime: file.mime,
    });
  }
  return id;
}

/** a record after a change: what is left out stays, what is null is cleared */
function changedEntry(who: OwnerContext, before: Entry, input: ChangeInput): Entry {
  const fuel = before.type === "fuel";
  const after: Entry = {
    ...before,
    at: input.date === undefined ? before.at : mustMoment(input.date, who),
    odometer: given(input.odometer, before.odometer),
    cost: minorOr(input.cost, before.cost),
    title: given(input.title, before.title),
    place: given(input.place, before.place),
    note: given(input.note, before.note) || null,
    items:
      before.type === "repair" && input.items !== undefined ? itemsOf(input.items) : before.items,
    ...(fuel && {
      volumeMl: input.liters === undefined ? before.volumeMl : toMl(input.liters),
      grade: given(input.grade, before.grade),
      fullTank: input.fullTank ?? before.fullTank,
      missedPrevious: input.missedPrevious ?? before.missedPrevious,
      onboardConsumption: given(input.onboardConsumption, before.onboardConsumption),
    }),
    ...(before.type === "expense" && { category: input.category ?? before.category }),
    ...(before.type === "tires" && {
      tireAction: input.action ?? before.tireAction,
      season: given(input.season, before.season),
    }),
  };
  if ((after.type === "fuel" || after.type === "mileage") && after.odometer === null) {
    throw new CarError("CAR_MISSING_VALUE", "this record needs the odometer");
  }
  if ((after.type === "fuel" || after.type === "expense") && after.cost === null) {
    throw new CarError("CAR_MISSING_VALUE", "this record needs the sum");
  }
  return after;
}

export async function changeRecord(
  services: Services,
  who: OwnerContext,
  input: ChangeInput,
): Promise<{ before: Entry; after: Entry }> {
  const before = await mustEntry(services, who.userId, input.id);
  const after = changedEntry(who, before, input);
  await services.atomic((stores) => stores.entries.update(who.userId, after));
  return { before, after };
}

export async function removeRecord(services: Services, userId: string, id: string): Promise<void> {
  const entry = await mustEntry(services, userId, id);
  const files = await services.files.ofEntry(userId, entry.id);
  await services.entries.remove(userId, entry.id);
  for (const file of files) await letGo(services, userId, file.artifactId, file.origin);
}

/** price of a litre as the owner would type it */
export const pricePerLiter = (entry: Entry): number | undefined =>
  entry.volumeMl && entry.cost !== null
    ? completeFuel<FuelSums>({ liters: fromMl(entry.volumeMl), cost: fromMinor(entry.cost) })
        .pricePerLiter
    : undefined;
