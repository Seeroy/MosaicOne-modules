import type { OwnerContext } from "@mosaic/sdk";
import { basicMatching, foundOfBasic } from "../../domain/reference.ts";
import type { Catalogue, Found, ProductView } from "../../shared/contract.ts";
import { validBarcode } from "../../domain/barcode.ts";
import { FoodError } from "../../domain/errors.ts";
import type { ProductFields } from "../../shared/input.ts";
import { MAX_FOUND } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import { barcodeOnline } from "../sources/openfood.ts";

export async function mustProduct(
  services: Services,
  userId: string,
  id: string,
): Promise<ProductView> {
  const found = await services.products.get(userId, id);
  if (!found) throw new FoodError("FOOD_NOT_FOUND", "no product with this id");
  return found;
}

async function checkBarcode(
  services: Services,
  userId: string,
  barcode: string | null,
  id: string | undefined,
): Promise<void> {
  if (barcode === null) return;
  const taken = await services.products.byBarcode(userId, barcode);
  if (taken && taken.id !== id) throw new FoodError("FOOD_BARCODE_TAKEN", taken.name);
}

/** a new product without `id`, otherwise the fields replace those of the one named */
export async function saveProduct(
  services: Services,
  userId: string,
  fields: ProductFields,
  id?: string,
): Promise<{ before: ProductView | null; product: ProductView }> {
  const before = id === undefined ? null : await mustProduct(services, userId, id);
  await checkBarcode(services, userId, fields.barcode, id);
  const saved = before ? before.id : await services.products.add(userId, fields, services.now());
  if (before) await services.products.replace(userId, saved, fields, services.now());
  await services.changed(userId);
  return { before, product: await mustProduct(services, userId, saved) };
}

export async function setFavorite(
  services: Services,
  userId: string,
  id: string,
  favorite: boolean,
): Promise<void> {
  if (!(await services.products.setFavorite(userId, id, favorite, services.now()))) {
    throw new FoodError("FOOD_NOT_FOUND", "no product with this id");
  }
  await services.changed(userId);
}

export async function removeProduct(services: Services, userId: string, id: string): Promise<void> {
  if (!(await services.products.remove(userId, id))) {
    throw new FoodError("FOOD_NOT_FOUND", "no product with this id");
  }
  await services.changed(userId);
}

/** the owner's products and the plain foods built in, nothing leaves the hub */
export async function catalogueOf(
  services: Services,
  who: OwnerContext,
  query: string,
): Promise<Catalogue> {
  const own = await services.products.list(who.userId, { words: query, limit: MAX_FOUND });
  const basic = basicMatching(query)
    .slice(0, 8)
    .map((food) => foundOfBasic(food, who.locale));
  return { own, basic };
}

/** a product of the owner with this code, otherwise what Open Food Facts knows of it */
export async function byBarcode(
  services: Services,
  who: OwnerContext,
  barcode: string,
): Promise<{ own: ProductView | null; found: Found | null }> {
  if (!validBarcode(barcode)) {
    throw new FoodError("FOOD_INVALID", "the digits of the barcode do not add up");
  }
  const own = await services.products.byBarcode(who.userId, barcode);
  if (own) return { own, found: null };
  return { own: null, found: await barcodeOnline(services, barcode, who.locale) };
}
