import { type OwnerContext, todayIn, utcToLocal } from "@mosaic/sdk";
import { adviceFor } from "../../domain/advice.ts";
import { targetOf } from "../../domain/goals.ts";
import { totalsOf } from "../../domain/nutrition.ts";
import type { DayView, MealView, ProductView } from "../../shared/contract.ts";
import { lastDays, shiftDay } from "../../shared/days.ts";
import type { Outside } from "../../shared/kinds.ts";
import { MAX_PRODUCTS } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import { busyOn } from "../sources/calendar.ts";
import { trainingOf } from "../sources/sport.ts";
import { readGoals } from "./goals.ts";
import { waterOn } from "./water.ts";

const HABIT_DAYS = 60;

/** favourites and what is eaten often, in that order: what is worth offering */
async function shelfOf(services: Services, userId: string, today: string): Promise<ProductView[]> {
  const [products, usage] = await Promise.all([
    services.products.list(userId, { limit: MAX_PRODUCTS }),
    services.meals.usage(userId, shiftDay(today, -HABIT_DAYS)),
  ]);
  const times = (product: ProductView) => usage.get(product.id) ?? 0;
  return products
    .filter((product) => product.favorite || times(product) > 0)
    .toSorted(
      (one, other) => Number(other.favorite) - Number(one.favorite) || times(other) - times(one),
    );
}

/** one day of the diary with everything counted; the remarks are only about today */
export async function dayOf(
  services: Services,
  who: OwnerContext,
  asked?: string,
): Promise<DayView> {
  const local = utcToLocal(services.now(), who.timeZone);
  const today = todayIn(who.timeZone, services.now());
  const date = asked ?? today;
  const isToday = date === today;
  const range = lastDays(date, 1);
  const [meals, water, goals, training, busy, shelf] = await Promise.all([
    services.meals.list(who.userId, range),
    waterOn(services, who.userId, date),
    readGoals(services, who.userId),
    trainingOf(services, who.userId, range),
    isToday ? busyOn(services, who, date) : [],
    isToday ? shelfOf(services, who.userId, today) : [],
  ]);
  const trained = training?.get(date) ?? null;
  const target = targetOf(goals, trained?.level ?? "rest");
  const totals = totalsOf(meals.flatMap((meal) => meal.items));
  const missing: Outside[] = [
    ...(training === null ? (["sport"] as const) : []),
    ...(busy === null ? (["calendar"] as const) : []),
  ];
  return {
    date,
    today,
    meals,
    totals,
    target,
    water,
    training: trained,
    advice: isToday
      ? adviceFor({
          time: local.slice(11),
          totals,
          target,
          water,
          eaten: new Set(meals.map((meal: MealView) => meal.kind)),
          training: trained,
          busy: busy ?? [],
          shelf,
        })
      : [],
    missing,
  };
}
