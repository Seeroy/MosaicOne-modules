import { z } from "zod";
import { type Found, FoundSchema } from "../shared/contract.ts";
import { MAX_BRAND, MAX_KCAL_PER_100, MAX_NAME } from "../shared/limits.ts";
import { tenth } from "./nutrition.ts";

const PRODUCT_HOST = "world.openfoodfacts.org";
const SEARCH_HOST = "search.openfoodfacts.org";

const FIELDS =
  "code,product_name,product_name_ru,product_name_en,brands,serving_quantity,nutriments";
const KJ_PER_KCAL = 4.184;

export const productUrl = (barcode: string): string =>
  `https://${PRODUCT_HOST}/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${FIELDS}`;

/** the search reads Lucene syntax, which a name of a food is not */
export const searchWords = (query: string): string =>
  query
    .replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const searchUrl = (words: string, size: number): string =>
  `https://${SEARCH_HOST}/search?${new URLSearchParams({
    q: words,
    page_size: String(size),
    // the same for every owner: it only widens which names are searched
    langs: "ru,en",
    fields: FIELDS,
  }).toString()}`;

const Loose = z.object({
  code: z.string().catch(""),
  product_name: z.string().catch(""),
  product_name_ru: z.string().catch(""),
  product_name_en: z.string().catch(""),
  brands: z.union([z.string(), z.array(z.string())]).catch(""),
  serving_quantity: z.union([z.number(), z.string()]).catch(""),
  nutriments: z.record(z.string(), z.unknown()).catch({}),
});

const figure = (value: unknown, most: number): number | null => {
  const read = typeof value === "string" ? Number(value) : value;
  return typeof read === "number" && Number.isFinite(read) && read >= 0 && read <= most
    ? tenth(read)
    : null;
};

/** one product as Open Food Facts tells it; null without a name or an energy that can be so */
export function foundIn(raw: unknown, locale: string): Found | null {
  const parsed = Loose.safeParse(raw);
  if (!parsed.success) return null;
  const product = parsed.data;
  const own = locale === "en" ? product.product_name_en : product.product_name_ru;
  const name = (own || product.product_name).trim().slice(0, MAX_NAME);
  const values = product.nutriments;
  const kilojoules = figure(values["energy_100g"], MAX_KCAL_PER_100 * KJ_PER_KCAL);
  const kcal =
    figure(values["energy-kcal_100g"], MAX_KCAL_PER_100) ??
    (kilojoules === null ? null : tenth(kilojoules / KJ_PER_KCAL));
  if (name === "" || kcal === null) return null;
  const brands = Array.isArray(product.brands) ? product.brands : product.brands.split(",");
  const portion = figure(product.serving_quantity || null, 5000);
  const checked = FoundSchema.safeParse({
    barcode: /^\d{8,14}$/.test(product.code) ? product.code : null,
    name,
    // the search writes the language in front of a brand, as in "xx:acme"
    brand: (brands[0] ?? "")
      .replace(/^[a-z]{2}:/, "")
      .trim()
      .slice(0, MAX_BRAND),
    kcal,
    protein: figure(values["proteins_100g"], 100),
    fat: figure(values["fat_100g"], 100),
    carbs: figure(values["carbohydrates_100g"], 100),
    portionGrams: portion === null || portion === 0 ? null : portion,
  });
  return checked.success ? checked.data : null;
}

const ProductAnswer = z.object({ status: z.number(), product: z.unknown().optional() });
const SearchAnswer = z.object({ hits: z.array(z.unknown()) });

export function productIn(body: unknown, locale: string): Found | null {
  const answer = ProductAnswer.parse(body);
  return answer.status === 1 ? foundIn(answer.product, locale) : null;
}

export const hitsIn = (body: unknown, locale: string): Found[] =>
  SearchAnswer.parse(body).hits.flatMap((hit) => foundIn(hit, locale) ?? []);
