import type { OwnerContext } from "@mosaic/sdk";
import { monthOf } from "../../shared/days.ts";
import { WARN_PERCENT } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import { openBook } from "./book.ts";
import { budgetLine, budgetStates } from "./budgets.ts";

/** the budgets an expense of this day touches that are running out, for the answer of a write */
export async function warningsFor(
  services: Services,
  who: OwnerContext,
  spent: { date: string; categoryId: string | null },
): Promise<string[]> {
  const states = await budgetStates(services, who.userId, monthOf(spent.date));
  const touched = states.filter(
    ({ budget, percent }) =>
      percent >= WARN_PERCENT &&
      (budget.categoryId === null || budget.categoryId === spent.categoryId),
  );
  if (touched.length === 0) return [];
  const book = await openBook(services, who.userId);
  return touched.map((state) => budgetLine(state, book, who.locale));
}
