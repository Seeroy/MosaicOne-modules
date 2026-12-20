import type { Averages, MealView, ReportDay } from "../shared/contract.ts";
import { daysOf, type Range } from "../shared/days.ts";
import type { Goals } from "../shared/input.ts";
import type { TrainingLevel } from "../shared/kinds.ts";
import { targetOf, verdictOf } from "./goals.ts";
import { tenth, totalsOf } from "./nutrition.ts";

export interface Journal {
  meals: readonly MealView[];
  water: ReadonlyMap<string, number>;
  training: ReadonlyMap<string, TrainingLevel>;
  goals: Goals;
  today: string;
}

export function reportDays(range: Range, journal: Journal): ReportDay[] {
  return daysOf(range).map((date) => {
    const meals = journal.meals.filter((meal) => meal.date === date);
    const totals = totalsOf(meals.flatMap((meal) => meal.items));
    const target = targetOf(journal.goals, journal.training.get(date) ?? "rest");
    // an unfinished day is not yet under its goal
    const judged = meals.length > 0 && target.kcal !== null;
    const verdict = judged && target.kcal !== null ? verdictOf(totals.kcal, target.kcal) : null;
    return {
      date,
      meals: meals.length,
      ...totals,
      water: journal.water.get(date) ?? 0,
      target: target.kcal,
      bonus: target.bonus,
      verdict: date === journal.today && verdict === "under" ? null : verdict,
    };
  });
}

export function averagesOf(days: readonly ReportDay[], today: string): Averages | null {
  const logged = days.filter((day) => day.meals > 0);
  const over = logged.filter((day) => day.date !== today);
  const counted = over.length > 0 ? over : logged;
  if (counted.length === 0) return null;
  const mean = (pick: (day: ReportDay) => number, from = counted) =>
    tenth(from.reduce((total, day) => total + pick(day), 0) / Math.max(1, from.length));
  const wet = days.filter((day) => day.water > 0 && day.date !== today);
  const verdicts = (verdict: string) => counted.filter((day) => day.verdict === verdict).length;
  return {
    days: counted.length,
    kcal: Math.round(mean((day) => day.kcal)),
    protein: mean((day) => day.protein),
    fat: mean((day) => day.fat),
    carbs: mean((day) => day.carbs),
    water: Math.round(mean((day) => day.water, wet)),
    under: verdicts("under"),
    within: verdicts("within"),
    over: verdicts("over"),
  };
}
