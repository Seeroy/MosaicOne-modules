import type { Totals } from "../shared/contract.ts";
import type { Item } from "../shared/input.ts";

export const MACROS = ["protein", "fat", "carbs"] as const;
export type Macro = (typeof MACROS)[number];

export interface Figures {
  kcal: number;
  protein: number | null;
  fat: number | null;
  carbs: number | null;
}

export const tenth = (value: number): number => Math.round(value * 10) / 10;

const scaled = (figures: Figures, ratio: number): Figures => {
  const part = (value: number | null) => (value === null ? null : tenth(value * ratio));
  return {
    kcal: Math.round(figures.kcal * ratio),
    protein: part(figures.protein),
    fat: part(figures.fat),
    carbs: part(figures.carbs),
  };
};

/** the figures of a portion from those of 100 g */
export const portionOf = (per100: Figures, grams: number): Figures => scaled(per100, grams / 100);

/** the figures of 100 g from those of a portion */
export const per100Of = (portion: Figures, grams: number): Figures => scaled(portion, 100 / grams);

/** another weight of the same thing; without an old weight only the weight is written */
export function reweighed(item: Item, grams: number): Item {
  if (item.grams === null) return { ...item, grams };
  return { ...item, ...scaled(item, grams / item.grams), grams };
}

export function totalsOf(items: ReadonlyArray<Figures>): Totals {
  const sum = (pick: (item: Figures) => number | null) =>
    tenth(items.reduce((total, item) => total + (pick(item) ?? 0), 0));
  return {
    kcal: Math.round(sum((item) => item.kcal)),
    protein: sum((item) => item.protein),
    fat: sum((item) => item.fat),
    carbs: sum((item) => item.carbs),
    partial: items.some((item) => MACROS.some((macro) => item[macro] === null)),
  };
}

/** Atwater factors, used when a source names the macros and no energy */
export const kcalFromMacros = (protein: number, fat: number, carbs: number): number =>
  Math.round(protein * 4 + fat * 9 + carbs * 4);
