import type { Target } from "../shared/contract.ts";
import type { Goals } from "../shared/input.ts";
import type { TrainingLevel, Verdict } from "../shared/kinds.ts";

const SHARE = { rest: 0, light: 0.5, moderate: 1, hard: 1.5 } as const satisfies Record<
  TrainingLevel,
  number
>;

const bonusOf = (goals: Goals, level: TrainingLevel): number =>
  Math.round(goals.trainingBonus * SHARE[level]);

/** the goal of one day: a done workout raises the energy, the other goals stay */
export function targetOf(goals: Goals, level: TrainingLevel): Target {
  const bonus = goals.kcal === null ? 0 : bonusOf(goals, level);
  return {
    kcal: goals.kcal === null ? null : goals.kcal + bonus,
    protein: goals.protein,
    fat: goals.fat,
    carbs: goals.carbs,
    water: goals.water,
    bonus,
  };
}

// a tenth either way is inside the precision of any diary
const SLACK = 0.1;

export function verdictOf(eaten: number, target: number): Verdict {
  if (eaten > target * (1 + SLACK)) return "over";
  return eaten < target * (1 - SLACK) ? "under" : "within";
}
