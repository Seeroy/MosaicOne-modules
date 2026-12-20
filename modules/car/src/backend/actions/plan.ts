import type { OwnerContext } from "@mosaic/sdk";
import { completeFuel, sumOfItems } from "../../domain/fuel-sums.ts";
import { CarError } from "../errors.ts";
import type {
  ExpenseFields,
  FuelFields,
  MileageFields,
  RepairFields,
  TireWorkFields,
} from "../../shared/input.ts";
import type { EntryType } from "../../shared/kinds.ts";
import { MAX_LITERS } from "../../shared/limits.ts";
import { toMinor, toMl } from "../../shared/units.ts";
import type { Car, EntryFields, Item } from "../model.ts";
import type { Services } from "../services.ts";
import type { Stores } from "../stores/index.ts";
import { findCar, mustBeOwned } from "./cars.ts";
import { momentOrNow } from "./dates.ts";
import { type ReceiptIds, receiptIdsOf } from "./receipts.ts";

export type RecordFields =
  | ({ type: "fuel" } & FuelFields)
  | ({ type: "repair" } & RepairFields)
  | ({ type: "mileage" } & MileageFields & ReceiptIds)
  | ({ type: "tires" } & TireWorkFields)
  | ({ type: "expense" } & ExpenseFields);

export interface Planned {
  car: Car;
  fields: EntryFields;
  items: Item[];
  receipts: string[];
}

const missing = (what: string): never => {
  throw new CarError("CAR_MISSING_VALUE", `ask the owner for ${what}`);
};

export const itemsOf = (items: RepairFields["items"]): Item[] =>
  (items ?? []).map((item) => ({
    kind: item.kind,
    name: item.name,
    quantity: item.quantity ?? 1,
    unitPrice: item.unitPrice === undefined ? null : toMinor(item.unitPrice),
  }));

const blank = {
  volumeMl: null,
  grade: null,
  fullTank: null,
  missedPrevious: null,
  onboardConsumption: null,
  tireAction: null,
  season: null,
  category: null,
  title: null,
  place: null,
} satisfies Partial<EntryFields>;

type Details = Pick<EntryFields, "cost"> & Partial<EntryFields>;

/** what each type adds, refusing a record that lacks what the journal needs */
function detailsOf(input: RecordFields): { details: Details; items: Item[] } {
  const cost = "cost" in input && input.cost !== undefined ? toMinor(input.cost) : null;
  switch (input.type) {
    case "fuel": {
      const sums = completeFuel(input);
      if (input.odometer === undefined) missing("the odometer");
      const liters = sums.liters ?? missing("the litres");
      // a total and a price that do not fit each other give an absurd volume
      if (liters <= 0 || liters > MAX_LITERS) missing("the litres");
      return {
        details: {
          cost: toMinor(sums.cost ?? missing("the total or the price of a litre")),
          volumeMl: toMl(liters),
          grade: input.grade ?? null,
          fullTank: input.fullTank ?? true,
          missedPrevious: input.missedPrevious ?? false,
          onboardConsumption: input.onboardConsumption ?? null,
          place: input.place ?? null,
        },
        items: [],
      };
    }
    case "repair": {
      const items = input.items ?? [];
      if (!input.title && items.length === 0) missing("what was done");
      const total = input.cost ?? sumOfItems(items) ?? missing("the total");
      return {
        details: { cost: toMinor(total), title: input.title ?? null, place: input.place ?? null },
        items: itemsOf(input.items),
      };
    }
    case "mileage":
      if (input.odometer === undefined) missing("the odometer");
      return { details: { cost: null }, items: [] };
    case "tires":
      return {
        details: {
          cost,
          tireAction: input.action,
          season: input.season ?? null,
          title: input.title ?? null,
          place: input.place ?? null,
        },
        items: [],
      };
    case "expense":
      if (input.cost === undefined) missing("the sum");
      return {
        details: {
          cost,
          category: input.category,
          title: input.title ?? null,
          place: input.place ?? null,
        },
        items: [],
      };
    default:
      return input satisfies never;
  }
}

/** a record as it would be written, writes nothing */
export async function planRecord(
  services: Pick<Services, "now">,
  stores: Pick<Stores, "cars">,
  who: OwnerContext,
  input: RecordFields,
  source: EntryFields["source"],
): Promise<Planned> {
  const car = mustBeOwned(await findCar(stores, who.userId, input.car));
  const { details, items } = detailsOf(input);
  const type: EntryType = input.type;
  return {
    car,
    items,
    receipts: receiptIdsOf(input),
    fields: {
      ...blank,
      ...details,
      carId: car.id,
      type,
      at: momentOrNow(input.date, who, services.now()),
      odometer: input.odometer ?? null,
      note: input.note || null,
      source,
    },
  };
}
