import type { ProductView } from "../shared/contract.ts";
import { FoodError } from "./errors.ts";
import { type Item, ItemSchema, type SaidItem } from "../shared/input.ts";
import { type Figures, portionOf } from "./nutrition.ts";
import { basicFood, foundOfBasic } from "./reference.ts";
import { sameName } from "./words-match.ts";

const DEFAULT_GRAMS = 100;

export type Resolved = { item: Item } | { unknown: string };

const figuresSaid = (said: SaidItem, kcal: number): Figures => ({
  kcal: Math.round(kcal),
  protein: said.protein ?? null,
  fat: said.fat ?? null,
  carbs: said.carbs ?? null,
});

const built = (fields: Record<string, unknown>, said: SaidItem): Resolved => {
  const parsed = ItemSchema.safeParse(fields);
  return parsed.success ? { item: parsed.data } : { unknown: said.name };
};

/** the weight told, or the pieces times the weight of one; null when pieces of unknown weight are told */
function weightOf(said: SaidItem, piece: number | null, usual: number): number | null {
  if (said.grams !== undefined) return said.grams;
  if (said.count === undefined) return usual;
  return piece === null ? null : said.count * piece;
}

function fromProduct(said: SaidItem, product: ProductView): Resolved {
  const portion = product.portionGrams;
  const grams = weightOf(said, portion, portion ?? DEFAULT_GRAMS);
  if (grams === null) return { unknown: said.name };
  return built(
    { name: product.name, grams, ...portionOf(product, grams), productId: product.id },
    said,
  );
}

/** own catalogue first, then figures told, then the plain foods built in; the rest stays unknown */
export function resolveItem(said: SaidItem, own: readonly ProductView[], locale: string): Resolved {
  if (said.productId !== undefined) {
    const product = own.find((item) => item.id === said.productId);
    if (!product) throw new FoodError("FOOD_NOT_FOUND", `no product ${said.productId}`);
    return fromProduct(said, product);
  }
  if (said.kcal !== undefined) {
    return built(
      {
        name: said.name,
        grams: said.grams ?? null,
        ...figuresSaid(said, said.kcal),
        estimated: said.estimated ?? false,
      },
      said,
    );
  }
  const named = own.find(
    (item) => sameName(item.name, said.name) || sameName(`${item.name} ${item.brand}`, said.name),
  );
  if (named) return fromProduct(said, named);
  const basic = basicFood(said.name);
  if (!basic) return { unknown: said.name };
  const found = foundOfBasic(basic, locale);
  const grams = weightOf(said, basic.piece ?? basic.portion, basic.portion);
  if (grams === null) return { unknown: said.name };
  return built({ name: found.name, grams, ...portionOf(found, grams), estimated: true }, said);
}
