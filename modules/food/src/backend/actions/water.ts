import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { shiftDay } from "../../shared/days.ts";
import { FoodError } from "../../domain/errors.ts";
import type { Services } from "../services.ts";
import { checkDay } from "./meals.ts";

export async function addWater(
  services: Services,
  who: OwnerContext,
  ml: number,
  date: string = todayIn(who.timeZone, services.now()),
): Promise<{ id: string; date: string; total: number }> {
  checkDay(services, who, date);
  const id = await services.water.add(who.userId, date, ml, services.now());
  await services.changed(who.userId);
  return { id, date, total: await waterOn(services, who.userId, date) };
}

export async function waterOn(services: Services, userId: string, date: string): Promise<number> {
  return (
    (await services.water.totals(userId, { from: date, to: shiftDay(date, 1) })).get(date) ?? 0
  );
}

export async function takeBackWater(
  services: Services,
  userId: string,
  date: string,
): Promise<void> {
  if (!(await services.water.removeLast(userId, date))) {
    throw new FoodError("FOOD_NOT_FOUND", "no water written on this day");
  }
  await services.changed(userId);
}
