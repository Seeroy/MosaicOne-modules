import type { Currency } from "../shared/currencies.ts";
import { monthOf, shiftMonth } from "../shared/days.ts";
import { convert, type Rates } from "./rates.ts";
import type { Spent } from "./model.ts";

export interface Foreign {
  currency: Currency;
  amount: number;
}

export interface Sum {
  /** minor units of the main currency */
  amount: number;
  /** what had no rate and is not in `amount` */
  unconverted: Foreign[];
}

/** adds up sums of several currencies into one, keeping apart what cannot be converted */
export function sumIn(
  items: ReadonlyArray<{ amount: number; currency: Currency }>,
  base: Currency,
  rates: Rates | null,
): Sum {
  const left = new Map<Currency, number>();
  const kept = new Map<Currency, number>();
  for (const { amount, currency } of items) {
    kept.set(currency, (kept.get(currency) ?? 0) + amount);
  }
  let total = 0;
  // each currency is converted once as a whole, so rounding does not pile up
  for (const [currency, amount] of kept) {
    const converted = convert(amount, currency, base, rates);
    if (converted === null) left.set(currency, amount);
    else total += converted;
  }
  return {
    amount: total,
    unconverted: [...left].map(([currency, amount]) => ({ currency, amount })),
  };
}

const ofKind = (operations: readonly Spent[], kind: "expense" | "income"): Spent[] =>
  operations.filter((item) => item.kind === kind);

export interface Share {
  categoryId: string | null;
  amount: number;
  count: number;
}

/** the spending by category, the largest first; money moved between accounts is not spending */
export function byCategory(
  operations: readonly Spent[],
  base: Currency,
  rates: Rates | null,
): Share[] {
  return [...Map.groupBy(ofKind(operations, "expense"), (item) => item.categoryId)]
    .map(([categoryId, items]) => ({
      categoryId,
      amount: sumIn(items, base, rates).amount,
      count: items.length,
    }))
    .filter((share) => share.amount > 0)
    .toSorted((a, b) => b.amount - a.amount);
}

export function spentByDay(
  operations: readonly Spent[],
  days: readonly string[],
  base: Currency,
  rates: Rates | null,
): Array<{ date: string; amount: number }> {
  const groups = Map.groupBy(ofKind(operations, "expense"), (item) => item.date);
  return days.map((date) => ({ date, amount: sumIn(groups.get(date) ?? [], base, rates).amount }));
}

export interface Totals {
  expense: number;
  income: number;
  unconverted: Foreign[];
}

export function totalsOf(
  operations: readonly Spent[],
  base: Currency,
  rates: Rates | null,
): Totals {
  const expense = sumIn(ofKind(operations, "expense"), base, rates);
  const income = sumIn(ofKind(operations, "income"), base, rates);
  const spent = ofKind(operations, "expense").concat(ofKind(operations, "income"));
  return {
    expense: expense.amount,
    income: income.amount,
    unconverted: sumIn(spent, base, rates).unconverted,
  };
}

/** the months up to `last`, oldest first */
export function monthTotals(
  operations: readonly Spent[],
  last: string,
  count: number,
  base: Currency,
  rates: Rates | null,
): Array<{ month: string; expense: number; income: number }> {
  const groups = Map.groupBy(operations, (item) => monthOf(item.date));
  return Array.from({ length: count }, (_, index) => {
    const month = shiftMonth(last, index - count + 1);
    const { expense, income } = totalsOf(groups.get(month) ?? [], base, rates);
    return { month, expense, income };
  });
}
