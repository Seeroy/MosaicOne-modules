import { portionOf } from "../../domain/nutrition.ts";
import type { Found, ProductView } from "../../shared/contract.ts";
import type { Item } from "../../shared/input.ts";

/** a chosen food: of the owner's catalogue, built in or of Open Food Facts */
export type Chosen = { own: ProductView } | { found: Found; basic?: boolean };

export const sourceOf = (chosen: Chosen): Found | ProductView =>
  "own" in chosen ? chosen.own : chosen.found;

/** the usual portion of a chosen food, 100 g when it has none */
export function itemOf(chosen: Chosen): Item {
  const food = sourceOf(chosen);
  const grams = food.portionGrams ?? 100;
  return {
    name: food.name,
    grams,
    ...portionOf(food, grams),
    productId: "own" in chosen ? chosen.own.id : null,
    estimated: "found" in chosen && chosen.basic === true,
  };
}
