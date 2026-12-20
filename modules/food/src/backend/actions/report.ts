import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { averagesOf, reportDays } from "../../domain/report.ts";
import type { Report } from "../../shared/contract.ts";
import { lastDays } from "../../shared/days.ts";
import { type Period, PERIOD_DAYS } from "../../shared/kinds.ts";
import type { Services } from "../services.ts";
import { trainingOf } from "../sources/sport.ts";
import { readGoals } from "./goals.ts";

export async function reportOf(
  services: Services,
  who: OwnerContext,
  period: Period,
): Promise<Report> {
  const today = todayIn(who.timeZone, services.now());
  const range = lastDays(today, PERIOD_DAYS[period]);
  const [meals, water, goals, training] = await Promise.all([
    services.meals.list(who.userId, range),
    services.water.totals(who.userId, range),
    readGoals(services, who.userId),
    trainingOf(services, who.userId, range),
  ]);
  const days = reportDays(range, {
    meals,
    water,
    goals,
    today,
    training: new Map([...(training ?? [])].map(([date, found]) => [date, found.level])),
  });
  return { period, today, goals, days, averages: averagesOf(days, today) };
}
