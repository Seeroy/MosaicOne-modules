import type { OperationView } from "../../shared/contract.ts";
import type { Currency } from "../../shared/currencies.ts";

export interface Day {
  date: string;
  operations: OperationView[];
  /** what was spent that day, apart for each currency */
  spent: Array<{ currency: Currency; amount: number }>;
}

/** cuts a list that is already ordered by day */
export function byDay(operations: readonly OperationView[]): Day[] {
  const days: Day[] = [];
  for (const operation of operations) {
    let day = days.at(-1);
    if (day?.date !== operation.date) {
      day = { date: operation.date, operations: [], spent: [] };
      days.push(day);
    }
    day.operations.push(operation);
    if (operation.kind !== "expense") continue;
    const sum = day.spent.find((item) => item.currency === operation.currency);
    if (sum) sum.amount += operation.amount;
    else day.spent.push({ currency: operation.currency, amount: operation.amount });
  }
  return days;
}
