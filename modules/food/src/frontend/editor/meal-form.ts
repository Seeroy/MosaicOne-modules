import { reweighed } from "../../domain/nutrition.ts";
import { type Item, type MealFields, MealFieldsSchema } from "../../shared/input.ts";
import type { MealKind } from "../../shared/kinds.ts";
import { readNumber, writtenNumber } from "../common/numbers.ts";

export const FIGURES = ["kcal", "protein", "fat", "carbs"] as const;
export type FigureName = (typeof FIGURES)[number];

export interface ItemForm {
  key: string;
  name: string;
  grams: string;
  kcal: string;
  protein: string;
  fat: string;
  carbs: string;
  productId: string | null;
  estimated: boolean;
  /** the portion another weight is counted from, so that retyping a weight loses nothing */
  base: Item | null;
}

export interface MealForm {
  date: string;
  time: string;
  kind: MealKind;
  note: string;
  items: ItemForm[];
}

export type Problem = "items" | "name" | "kcal" | "number" | "future" | "date";

export function itemForm(item: Item, locale: string): ItemForm {
  return {
    key: crypto.randomUUID(),
    name: item.name,
    grams: writtenNumber(item.grams, locale),
    kcal: writtenNumber(item.kcal, locale),
    protein: writtenNumber(item.protein, locale),
    fat: writtenNumber(item.fat, locale),
    carbs: writtenNumber(item.carbs, locale),
    productId: item.productId,
    estimated: item.estimated,
    base: item,
  };
}

export const blankItem = (): ItemForm => ({
  key: crypto.randomUUID(),
  name: "",
  grams: "",
  kcal: "",
  protein: "",
  fat: "",
  carbs: "",
  productId: null,
  estimated: false,
  base: null,
});

export const mealForm = (
  meal: { date: string; time: string | null; kind: MealKind; note: string; items: readonly Item[] },
  locale: string,
): MealForm => ({
  date: meal.date,
  time: meal.time ?? "",
  kind: meal.kind,
  note: meal.note,
  items: meal.items.map((item) => itemForm(item, locale)),
});

/** another weight carries the figures with it, when there is a weighed portion to count from */
export function withWeight(item: ItemForm, grams: string, locale: string): ItemForm {
  const value = readNumber(grams);
  if (!item.base || item.base.grams === null || !value || value <= 0) return { ...item, grams };
  const scaled = reweighed(item.base, value);
  return {
    ...item,
    grams,
    kcal: writtenNumber(scaled.kcal, locale),
    protein: writtenNumber(scaled.protein, locale),
    fat: writtenNumber(scaled.fat, locale),
    carbs: writtenNumber(scaled.carbs, locale),
  };
}

/** a figure typed by hand is no estimate any more and becomes what weights are counted from */
export function withFigure(item: ItemForm, name: FigureName, text: string): ItemForm {
  const next = { ...item, [name]: text, estimated: false };
  const [grams, kcal, protein, fat, carbs] = [
    next.grams,
    next.kcal,
    next.protein,
    next.fat,
    next.carbs,
  ].map(readNumber);
  const whole =
    grams && kcal !== null && kcal !== undefined && ![protein, fat, carbs].includes(undefined);
  return {
    ...next,
    base: whole
      ? {
          name: next.name,
          grams,
          kcal,
          protein: protein ?? null,
          fat: fat ?? null,
          carbs: carbs ?? null,
          productId: next.productId,
          estimated: false,
        }
      : null,
  };
}

function readItem(item: ItemForm): Item | Problem {
  if (item.name.trim() === "") return "name";
  const [grams, kcal, protein, fat, carbs] = [
    item.grams,
    item.kcal,
    item.protein,
    item.fat,
    item.carbs,
  ].map(readNumber);
  if ([grams, kcal, protein, fat, carbs].includes(undefined)) return "number";
  if (kcal === null) return "kcal";
  return {
    name: item.name.trim(),
    grams: grams ?? null,
    kcal: kcal ?? 0,
    protein: protein ?? null,
    fat: fat ?? null,
    carbs: carbs ?? null,
    productId: item.productId,
    estimated: item.estimated,
  };
}

export function readForm(
  form: MealForm,
  today: string,
): { fields: MealFields } | { problem: Problem } {
  if (form.date === "") return { problem: "date" };
  if (form.date > today) return { problem: "future" };
  if (form.items.length === 0) return { problem: "items" };
  const items: Item[] = [];
  for (const item of form.items) {
    const read = readItem(item);
    if (typeof read === "string") return { problem: read };
    items.push(read);
  }
  const parsed = MealFieldsSchema.safeParse({
    date: form.date,
    time: form.time === "" ? null : form.time,
    kind: form.kind,
    note: form.note,
    items,
  });
  return parsed.success ? { fields: parsed.data } : { problem: "number" };
}

const bare = ({ items, ...meal }: MealForm) => ({
  ...meal,
  items: items.map(({ key: _key, base: _base, ...item }) => item),
});

export const isChanged = (before: MealForm, after: MealForm): boolean =>
  JSON.stringify(bare(before)) !== JSON.stringify(bare(after));
