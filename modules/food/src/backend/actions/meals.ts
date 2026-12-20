import { type OwnerContext, todayIn, utcToLocal } from "@mosaic/sdk";
import { kindAt } from "../../domain/meal-kind.ts";
import { reweighed } from "../../domain/nutrition.ts";
import { parsePhrase } from "../../domain/phrase.ts";
import { resolveItem } from "../../domain/resolve.ts";
import type { MealView } from "../../shared/contract.ts";
import { shiftDay } from "../../shared/days.ts";
import { FoodError } from "../../domain/errors.ts";
import { type Item, type MealFields, MealFieldsSchema, type SaidItem } from "../../shared/input.ts";
import type { MealKind, Source } from "../../shared/kinds.ts";
import { MAX_PRODUCTS } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import type { Stores } from "../stores/index.ts";

export function checkDay(services: Services, who: OwnerContext, date: string): void {
  if (date > todayIn(who.timeZone, services.now())) throw new FoodError("FOOD_FUTURE_DAY", date);
}

export async function mustMeal(services: Services, userId: string, id: string): Promise<MealView> {
  const found = await services.meals.get(userId, id);
  if (!found) throw new FoodError("FOOD_NOT_FOUND", "no meal with this id");
  return found;
}

export interface Said {
  date?: string | null | undefined;
  time?: string | null | undefined;
  kind?: MealKind | null | undefined;
  note?: string | undefined;
  items: readonly SaidItem[];
}

/** the day, the meal and the time a record gets when they are not told */
export function placeOf(services: Services, who: OwnerContext, said: Omit<Said, "items">) {
  const local = utcToLocal(services.now(), who.timeZone);
  const date = said.date ?? local.slice(0, 10);
  const now = date === local.slice(0, 10) ? local.slice(11) : null;
  // "for breakfast" said in the afternoon was not eaten now, so a named meal gets no time of its own
  const time = said.time ?? (said.kind ? null : now);
  return { date, time, kind: said.kind ?? (time ? kindAt(time) : "lunch") };
}

async function resolveAll(
  services: Services,
  who: OwnerContext,
  said: readonly SaidItem[],
): Promise<{ items: Item[]; unknown: string[] }> {
  const named = said.flatMap((item) => item.productId ?? []);
  const [listed, byId] = await Promise.all([
    services.products.list(who.userId, { limit: MAX_PRODUCTS * 10 }),
    services.products.byIds(who.userId, named),
  ]);
  const own = [...byId, ...listed];
  const items: Item[] = [];
  const unknown: string[] = [];
  for (const item of said) {
    const found = resolveItem(item, own, who.locale);
    if ("item" in found) items.push(found.item);
    else unknown.push(found.unknown);
  }
  return { items, unknown };
}

/** the fields of a meal from what was said, refused whole when a food of it cannot be counted */
export async function fieldsOf(
  services: Services,
  who: OwnerContext,
  said: Said,
): Promise<MealFields> {
  const { items, unknown } = await resolveAll(services, who, said.items);
  if (unknown.length > 0) {
    throw new FoodError(
      "FOOD_UNKNOWN_ITEM",
      `no figures for: ${unknown.join(", ")}. Pass grams with kcal, protein, fat and carbs of the portion (estimated: true when guessed), or a productId from food.products`,
    );
  }
  const fields = { ...placeOf(services, who, said), note: said.note ?? "", items };
  const parsed = MealFieldsSchema.safeParse(fields);
  if (!parsed.success) throw new FoodError("FOOD_INVALID", parsed.error.issues[0]?.message);
  checkDay(services, who, parsed.data.date);
  return parsed.data;
}

export async function writeMeal(
  services: Services,
  stores: Stores,
  who: OwnerContext,
  fields: MealFields,
  source: Source,
): Promise<MealView> {
  checkDay(services, who, fields.date);
  const id = await stores.meals.add(who.userId, fields, source, { now: services.now() });
  const meal = await stores.meals.get(who.userId, id);
  if (!meal) throw new FoodError("FOOD_NOT_FOUND", "the meal was not kept");
  return meal;
}

export async function saveMeal(
  services: Services,
  who: OwnerContext,
  fields: MealFields,
  source: Source,
): Promise<MealView> {
  const meal = await services.atomically((stores) =>
    writeMeal(services, stores, who, fields, source),
  );
  await services.changed(who.userId);
  return meal;
}

export async function changeMeal(
  services: Services,
  who: OwnerContext,
  id: string,
  fields: MealFields,
): Promise<void> {
  checkDay(services, who, fields.date);
  const done = await services.atomically(({ meals }) =>
    meals.replace(who.userId, id, fields, services.now()),
  );
  if (!done) throw new FoodError("FOOD_NOT_FOUND", "no meal with this id");
  await services.changed(who.userId);
}

/** for "Undo": a meal the owner has already removed by hand is fine too */
export async function takeBackMeals(
  services: Services,
  userId: string,
  ids: readonly string[],
): Promise<void> {
  await services.atomically(async ({ meals }) => {
    for (const id of ids) await meals.remove(userId, id);
  });
  await services.changed(userId);
}

export async function removeMeal(services: Services, userId: string, id: string): Promise<void> {
  if (!(await services.meals.remove(userId, id))) {
    throw new FoodError("FOOD_NOT_FOUND", "no meal with this id");
  }
  await services.changed(userId);
}

/** puts a meal back as it was, under its old id */
export async function restoreMeal(
  services: Services,
  userId: string,
  meal: MealView,
): Promise<void> {
  const fields = MealFieldsSchema.parse(meal);
  await services.atomically(async ({ meals }) => {
    if (!(await meals.replace(userId, meal.id, fields, services.now()))) {
      await meals.add(userId, fields, meal.source, { now: services.now(), id: meal.id });
    }
  });
  await services.changed(userId);
}

export interface ItemChange {
  itemId: string;
  grams?: number | undefined;
  kcal?: number | undefined;
  protein?: number | undefined;
  fat?: number | undefined;
  carbs?: number | undefined;
  name?: string | undefined;
}

/** another weight rescales the figures; figures told outright replace the counted ones */
export async function changeItem(
  services: Services,
  who: OwnerContext,
  { itemId, grams, ...told }: ItemChange,
): Promise<{ before: MealView; meal: MealView }> {
  const before = await services.meals.byItem(who.userId, itemId);
  if (!before) throw new FoodError("FOOD_NOT_FOUND", "no item with this id");
  const named = Object.fromEntries(Object.entries(told).filter(([, value]) => value !== undefined));
  const items = before.items.map((item) => {
    if (item.id !== itemId) return item;
    const weighed = grams === undefined ? item : reweighed(item, grams);
    return { ...weighed, ...named, ...(told.kcal !== undefined && { estimated: false }) };
  });
  const fields = MealFieldsSchema.safeParse({ ...before, items });
  if (!fields.success) throw new FoodError("FOOD_INVALID", fields.error.issues[0]?.message);
  await changeMeal(services, who, before.id, fields.data);
  return { before, meal: await mustMeal(services, who.userId, before.id) };
}

/** the meals of a kind on another day, written again on this one */
export async function repeatMeals(
  services: Services,
  who: OwnerContext,
  { from, kind, date }: { from: string; kind: MealKind; date?: string | undefined },
  source: Source,
): Promise<MealView[]> {
  const day = date ?? todayIn(who.timeZone, services.now());
  checkDay(services, who, day);
  const old = (await services.meals.list(who.userId, { from, to: shiftDay(from, 1) })).filter(
    (meal) => meal.kind === kind,
  );
  if (old.length === 0) throw new FoodError("FOOD_NOT_FOUND", `no ${kind} written on ${from}`);
  const made = await services.atomically(async (stores) => {
    const meals: MealView[] = [];
    for (const meal of old) {
      const fields = MealFieldsSchema.parse({ ...meal, date: day });
      meals.push(await writeMeal(services, stores, who, fields, source));
    }
    return meals;
  });
  await services.changed(who.userId);
  return made;
}

/** a line of words as the fields of a meal, with what could not be counted named apart */
export async function readWords(
  services: Services,
  who: OwnerContext,
  text: string,
  date?: string,
): Promise<{ meal: MealFields | null; unknown: string[] }> {
  const phrase = parsePhrase(text, todayIn(who.timeZone, services.now()));
  const { items, unknown } = await resolveAll(services, who, phrase.items);
  const missed = [...unknown, ...phrase.unread];
  if (items.length === 0) return { meal: null, unknown: missed };
  const place = placeOf(services, who, { ...phrase, date: phrase.date ?? date });
  const parsed = MealFieldsSchema.safeParse({ ...place, items });
  return { meal: parsed.success ? parsed.data : null, unknown: missed };
}
