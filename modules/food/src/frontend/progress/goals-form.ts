import { type Goals, GoalsSchema } from "../../shared/input.ts";
import { readNumber, writtenNumber } from "../common/numbers.ts";

export const GOAL_NAMES = ["kcal", "protein", "fat", "carbs", "water", "trainingBonus"] as const;
export type GoalName = (typeof GOAL_NAMES)[number];
export type GoalsForm = Record<GoalName, string>;

export const goalsForm = (goals: Goals, locale: string): GoalsForm => ({
  kcal: writtenNumber(goals.kcal, locale),
  protein: writtenNumber(goals.protein, locale),
  fat: writtenNumber(goals.fat, locale),
  carbs: writtenNumber(goals.carbs, locale),
  water: writtenNumber(goals.water, locale),
  trainingBonus: writtenNumber(goals.trainingBonus || null, locale),
});

/** null when some field holds what a goal cannot be */
export function readGoalsForm(form: GoalsForm): Goals | null {
  const read = (name: GoalName) => readNumber(form[name]);
  if (GOAL_NAMES.some((name) => read(name) === undefined)) return null;
  const parsed = GoalsSchema.safeParse({
    kcal: read("kcal"),
    protein: read("protein"),
    fat: read("fat"),
    carbs: read("carbs"),
    water: read("water"),
    trainingBonus: read("trainingBonus") ?? 0,
  });
  return parsed.success ? parsed.data : null;
}
