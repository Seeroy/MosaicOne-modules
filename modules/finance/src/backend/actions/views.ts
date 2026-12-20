import type { OwnerContext } from "@mosaic/sdk";
import { nameOf } from "../../domain/categories.ts";
import type { Spent } from "../../domain/model.ts";
import type { OperationView } from "../../shared/contract.ts";
import type { Book } from "./book.ts";

/** an operation with the names its ids stand for */
export function operationView(
  operation: Spent,
  book: Book,
  { locale }: Pick<OwnerContext, "locale">,
): OperationView {
  const account = book.accounts.find((item) => item.id === operation.accountId);
  const target = book.accounts.find((item) => item.id === operation.toAccountId);
  const category = book.categories.find((item) => item.id === operation.categoryId);
  return {
    id: operation.id,
    kind: operation.kind,
    date: operation.date,
    time: operation.time,
    amount: operation.amount,
    currency: operation.currency,
    accountId: operation.accountId,
    accountName: account?.name ?? "",
    toAccountId: operation.toAccountId,
    toAccountName: target?.name ?? null,
    toAmount: operation.toAmount,
    toCurrency: target?.currency ?? null,
    categoryId: operation.categoryId,
    categoryName: category ? nameOf(category, locale) : null,
    categoryIcon: category?.icon ?? null,
    merchant: operation.merchant,
    note: operation.note,
    source: operation.source,
  };
}
