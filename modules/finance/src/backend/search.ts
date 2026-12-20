import { clipLine, refType, type SearchProvider } from "@mosaic/sdk";
import type { Spent } from "../domain/model.ts";
import { MODULE_ID } from "./module.ts";
import type { Services } from "./services.ts";
import { longDay, moneyText, wordsOf } from "./words.ts";

/** one line for an operation outside its own screen */
export const titleOf = (operation: Spent, locale: string): string =>
  `${operation.merchant || wordsOf(locale)[operation.kind]}, ${moneyText(operation.amount, operation.currency, locale)}`;

export function financeSearch(services: Services): SearchProvider {
  return {
    id: "operations",
    title: "Финансы",
    // search is not told the language of the owner
    search: async ({ userId, query, limit }) =>
      (await services.operations.list(userId, { query }, limit)).map((operation) => ({
        id: operation.id,
        title: titleOf(operation, "ru"),
        snippet: clipLine(
          [longDay(operation.date, "ru"), operation.note].filter(Boolean).join(", "),
        ),
        path: `/m/finance/operations/${operation.id}`,
        ref: { type: refType(MODULE_ID, "operation"), id: operation.id },
      })),
  };
}
