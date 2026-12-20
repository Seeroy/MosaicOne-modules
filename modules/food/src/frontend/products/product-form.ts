import type { Found, ProductView } from "../../shared/contract.ts";
import { type Ingredient, type ProductFields, ProductFieldsSchema } from "../../shared/input.ts";
import type { ProductKind } from "../../shared/kinds.ts";
import { readNumber, writtenNumber } from "../common/numbers.ts";

export const PER_100 = ["kcal", "protein", "fat", "carbs"] as const;
export type Per100Name = (typeof PER_100)[number];

export interface IngredientForm {
  key: string;
  name: string;
  grams: string;
  per100: Pick<Ingredient, Per100Name>;
}

export interface ProductForm {
  kind: ProductKind;
  name: string;
  brand: string;
  barcode: string;
  portionGrams: string;
  favorite: boolean;
  origin: "own" | "openfoodfacts";
  kcal: string;
  protein: string;
  fat: string;
  carbs: string;
  ingredients: IngredientForm[];
  cookedGrams: string;
}

export const blankProduct = (kind: ProductKind, barcode = ""): ProductForm => ({
  kind,
  name: "",
  brand: "",
  barcode,
  portionGrams: "",
  favorite: false,
  origin: "own",
  kcal: "",
  protein: "",
  fat: "",
  carbs: "",
  ingredients: [],
  cookedGrams: "",
});

export const ingredientForm = (ingredient: Ingredient, locale: string): IngredientForm => ({
  key: crypto.randomUUID(),
  name: ingredient.name,
  grams: writtenNumber(ingredient.grams, locale),
  per100: {
    kcal: ingredient.kcal,
    protein: ingredient.protein,
    fat: ingredient.fat,
    carbs: ingredient.carbs,
  },
});

const figures = (food: Found | ProductView, locale: string) => ({
  name: food.name,
  brand: food.brand,
  barcode: food.barcode ?? "",
  portionGrams: writtenNumber(food.portionGrams, locale),
  kcal: writtenNumber(food.kcal, locale),
  protein: writtenNumber(food.protein, locale),
  fat: writtenNumber(food.fat, locale),
  carbs: writtenNumber(food.carbs, locale),
});

export const formOfFound = (found: Found, locale: string): ProductForm => ({
  ...blankProduct("food"),
  ...figures(found, locale),
  origin: "openfoodfacts",
});

export const formOfProduct = (product: ProductView, locale: string): ProductForm => ({
  ...figures(product, locale),
  kind: product.kind,
  favorite: product.favorite,
  origin: product.origin,
  ingredients: product.ingredients.map((item) => ingredientForm(item, locale)),
  cookedGrams: writtenNumber(product.cookedGrams, locale),
});

/** the fields as a route takes them, null while something is missing or is not a number */
export function readProduct(form: ProductForm): ProductFields | null {
  const portionGrams = readNumber(form.portionGrams);
  const common = {
    kind: form.kind,
    name: form.name,
    brand: form.brand,
    barcode: form.barcode.replace(/\s/g, "") || null,
    portionGrams,
    favorite: form.favorite,
  };
  if (portionGrams === undefined) return null;
  if (form.kind === "recipe") {
    const cookedGrams = readNumber(form.cookedGrams);
    if (cookedGrams === undefined) return null;
    const parsed = ProductFieldsSchema.safeParse({
      ...common,
      cookedGrams,
      ingredients: form.ingredients.map((item) => ({
        name: item.name,
        grams: readNumber(item.grams),
        ...item.per100,
      })),
    });
    return parsed.success ? parsed.data : null;
  }
  const [kcal, protein, fat, carbs] = PER_100.map((name) => readNumber(form[name]));
  if ([kcal, protein, fat, carbs].includes(undefined)) return null;
  const parsed = ProductFieldsSchema.safeParse({
    ...common,
    origin: form.origin,
    kcal,
    protein,
    fat,
    carbs,
  });
  return parsed.success ? parsed.data : null;
}

const bare = ({ ingredients, ...form }: ProductForm) => ({
  ...form,
  ingredients: ingredients.map(({ key: _key, ...item }) => item),
});

export const isChanged = (before: ProductForm, after: ProductForm): boolean =>
  JSON.stringify(bare(before)) !== JSON.stringify(bare(after));
