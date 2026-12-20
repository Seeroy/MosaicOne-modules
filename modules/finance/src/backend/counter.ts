import type { CounterProvider } from "@mosaic/sdk";
import { monthOf } from "../shared/days.ts";
import { OVER_PERCENT } from "../shared/limits.ts";
import { budgetStates } from "./actions/budgets.ts";
import type { Services } from "./services.ts";

/** budgets of the month that are used up */
export function financeCounter(services: Services): CounterProvider {
  return async ({ userId, date }) =>
    (await budgetStates(services, userId, monthOf(date))).filter(
      (state) => state.percent >= OVER_PERCENT,
    ).length;
}
