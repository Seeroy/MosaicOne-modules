import type { BudgetView, CategoryShare, OperationView } from "../shared/contract.ts";
import type { Currency } from "../shared/currencies.ts";
import { amountOfMinor } from "../shared/money.ts";
import { moneyText } from "./words.ts";

/** a sum as the model reads it: the number to reason with and the text to repeat */
export const sumLine = (minor: number, currency: Currency, locale: string) => ({
  amount: amountOfMinor(minor, currency),
  currency,
  text: moneyText(minor, currency, locale),
});

export const operationLine = (view: OperationView, locale: string) => ({
  id: view.id,
  kind: view.kind,
  date: view.date,
  time: view.time ?? undefined,
  sum: moneyText(view.amount, view.currency, locale),
  amount: amountOfMinor(view.amount, view.currency),
  currency: view.currency,
  account: view.accountName,
  to: view.toAccountName ?? undefined,
  arrived:
    view.toAmount !== null && view.toCurrency !== null && view.toCurrency !== view.currency
      ? moneyText(view.toAmount, view.toCurrency, locale)
      : undefined,
  category: view.categoryName ?? undefined,
  merchant: view.merchant || undefined,
  note: view.note || undefined,
  source: view.source,
});

export const budgetBrief = (view: BudgetView, locale: string) => ({
  id: view.id,
  name: view.name,
  limit: moneyText(view.limit, view.currency, locale),
  spent: moneyText(view.spent, view.currency, locale),
  percent: view.percent,
  level: view.level,
});

export const shareLine = (share: CategoryShare, currency: Currency, locale: string) => ({
  category: share.name,
  sum: moneyText(share.amount, currency, locale),
  operations: share.count,
});
