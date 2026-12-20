import { z } from "zod";
import { nameOf } from "../../domain/categories.ts";
import { guessCategory, findCategory } from "../../domain/rules.ts";
import { type Currency, isCurrency } from "../../shared/currencies.ts";
import { isDay, isTime } from "../../shared/days.ts";
import { MAX_MERCHANT, MAX_NOTE } from "../../shared/limits.ts";
import type { Book } from "./book.ts";

// a model is not held to the letter: what does not fit is dropped rather than failing the whole answer
const loose = <Schema extends z.ZodType>(schema: Schema) => schema.optional().catch(undefined);

export const ModelFields = z.object({
  kind: loose(z.enum(["expense", "income"])),
  amount: z.union([z.number(), z.string()]),
  currency: loose(z.string()),
  date: loose(z.string()),
  time: loose(z.string()),
  merchant: loose(z.string()),
  category: loose(z.string()),
  account: loose(z.string()),
  note: loose(z.string()),
});
export type ModelFields = z.output<typeof ModelFields>;

export const choicesOf = (book: Book, locale: string): string => {
  const categories = book.categories
    .filter((item) => !item.archived)
    .map((item) => `${nameOf(item, locale)} (${item.kind})`);
  const accounts = book.accounts.filter((item) => !item.archived).map((item) => item.name);
  return `Categories: ${categories.join("; ")}\nAccounts: ${accounts.join("; ") || "none"}`;
};

const currencyIn = (value: string | undefined): Currency | undefined => {
  const code = value?.trim().toUpperCase() ?? "";
  return isCurrency(code) ? code : undefined;
};

/** what a model answered, checked against what the package knows */
export function checked(fields: ModelFields, book: Book, today: string) {
  const kind = fields.kind ?? "expense";
  const merchant = (fields.merchant ?? "").slice(0, MAX_MERCHANT).trim();
  const note = (fields.note ?? "").slice(0, MAX_NOTE).trim();
  const named = fields.category ? findCategory(book.categories, fields.category, kind) : undefined;
  const date = fields.date && isDay(fields.date) && fields.date <= today ? fields.date : today;
  return {
    kind,
    amount: String(fields.amount).replace(/\s/g, "").replace(",", "."),
    currency: currencyIn(fields.currency),
    date,
    time: fields.time && isTime(fields.time) ? fields.time : null,
    merchant,
    note,
    account: fields.account,
    category: named ?? guessCategory({ kind, merchant, words: note }, book.categories, book.rules),
  };
}
