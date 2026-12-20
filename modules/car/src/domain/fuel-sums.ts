import { round } from "../shared/units.ts";

export interface FuelSums {
  liters?: number | undefined;
  pricePerLiter?: number | undefined;
  cost?: number | undefined;
}

/** any two of litres, price and total give the third */
export function completeFuel<Sums extends FuelSums>(sums: Sums): Sums {
  const { liters, pricePerLiter, cost } = sums;
  if (liters && pricePerLiter && cost === undefined) {
    return { ...sums, cost: round(liters * pricePerLiter) };
  }
  if (cost && pricePerLiter && liters === undefined) {
    return { ...sums, liters: round(cost / pricePerLiter) };
  }
  if (cost && liters && pricePerLiter === undefined) {
    return { ...sums, pricePerLiter: round(cost / liters) };
  }
  return sums;
}

/** the total of a work order whose every line has a price */
export function sumOfItems(
  items: ReadonlyArray<{ quantity?: number | undefined; unitPrice?: number | undefined }>,
): number | undefined {
  if (items.length === 0 || items.some((item) => item.unitPrice === undefined)) return undefined;
  return round(items.reduce((sum, item) => sum + (item.unitPrice ?? 0) * (item.quantity ?? 1), 0));
}
