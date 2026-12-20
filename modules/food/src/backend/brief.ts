import { type BriefProvider, todayIn } from "@mosaic/sdk";
import { totalsOf } from "../domain/nutrition.ts";
import { shiftDay } from "../shared/days.ts";
import { dayOf } from "./actions/day.ts";
import { eatenLine } from "./present.ts";
import type { Services } from "./services.ts";
import { wordsOf } from "./words.ts";

/** how long without a meal written before the brief stops mentioning food */
const QUIET_AFTER = 7;

/** the morning tells the goal and how yesterday went, the evening what is left; counted by code */
export function foodBrief(services: Services): BriefProvider {
  return async (request) => {
    const { edition, date, locale, userId } = request;
    const t = wordsOf(locale);
    const last = await services.meals.lastDate(userId);
    if (last === null || last < shiftDay(date, -QUIET_AFTER)) return [];
    const day = await dayOf(services, request, date);
    const lines: string[] = [];
    if (edition === "morning") {
      if (day.target.kcal !== null) {
        lines.push(t("brief.goal", { kcal: day.target.kcal }));
      }
      const before = shiftDay(date, -1);
      const meals = await services.meals.list(userId, { from: before, to: date });
      if (meals.length > 0) {
        lines.push(
          t("brief.yesterday", { kcal: totalsOf(meals.flatMap((meal) => meal.items)).kcal }),
        );
      }
    } else if (date === todayIn(request.timeZone, services.now())) {
      const { totals, target } = day;
      if (day.meals.length > 0) {
        lines.push(eatenLine(day, locale));
        if (target.protein !== null) {
          lines.push(
            t("brief.protein", { eaten: Math.round(totals.protein), goal: target.protein }),
          );
        }
      }
      if (target.water !== null) {
        lines.push(t("brief.waterOf", { ml: day.water, goal: target.water }));
      }
    }
    if (lines.length === 0) return [];
    return [
      { title: t("module"), lines, actions: [{ label: t("view.open"), navigate: "/m/food" }] },
    ];
  };
}
