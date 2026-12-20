import type { BudgetLevel } from "../shared/kinds.ts";
import { OVER_PERCENT, WARN_PERCENT } from "../shared/limits.ts";
import { percentOf } from "../shared/money.ts";
import type { Budget, Spent } from "./model.ts";
import type { Rates } from "./rates.ts";
import { type Foreign, sumIn } from "./report.ts";

export interface BudgetState {
  budget: Budget;
  spent: number;
  percent: number;
  level: BudgetLevel;
  unconverted: Foreign[];
}

const levelOf = (percent: number): BudgetLevel =>
  percent >= OVER_PERCENT ? "over" : percent >= WARN_PERCENT ? "warn" : "ok";

/** what a month's operations have used of a budget, in the currency of the budget */
export function stateOf(budget: Budget, month: readonly Spent[], rates: Rates | null): BudgetState {
  const counted = month.filter(
    (item) =>
      item.kind === "expense" &&
      (budget.categoryId === null || item.categoryId === budget.categoryId),
  );
  const { amount, unconverted } = sumIn(counted, budget.currency, rates);
  const percent = percentOf(amount, budget.amount);
  return { budget, spent: amount, percent, level: levelOf(percent), unconverted };
}

export const THRESHOLDS = [WARN_PERCENT, OVER_PERCENT] as const;
export type Threshold = (typeof THRESHOLDS)[number];

export interface Warning {
  /** thresholds reached and not yet told about, the highest is the one to tell */
  due: Threshold[];
  /** thresholds told about that the spending has dropped below, so they may be told again */
  stale: Threshold[];
}

export function warningOf(percent: number, told: ReadonlySet<number>): Warning {
  return {
    due: THRESHOLDS.filter((threshold) => percent >= threshold && !told.has(threshold)),
    stale: THRESHOLDS.filter((threshold) => percent < threshold && told.has(threshold)),
  };
}
