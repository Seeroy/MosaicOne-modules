import { accountFor, accountOfCurrency } from "../../domain/accounts.ts";
import type { Currency } from "../../shared/currencies.ts";
import { FinanceError } from "../../domain/errors.ts";
import { minorOfDecimal } from "../../shared/money.ts";
import type { Book } from "./book.ts";

/** the account a reading names, else the one the money would go to; null while there is none */
export function draftAccount(
  book: Book,
  wanted: { account?: string | null | undefined; currency?: Currency | null | undefined },
  base: Currency,
): { accountId: string | null; currency: Currency } {
  const named = wanted.account ? accountFor(book.accounts, wanted.account) : undefined;
  if (named && (!wanted.currency || wanted.currency === named.currency)) {
    return { accountId: named.id, currency: named.currency };
  }
  const usual = book.accounts.find((item) => item.isDefault && !item.archived);
  const currency = wanted.currency ?? usual?.currency ?? base;
  return { accountId: accountOfCurrency(book.accounts, currency)?.id ?? null, currency };
}

export function draftSum(decimal: string, currency: Currency): number {
  const minor = minorOfDecimal(decimal, currency);
  if (minor === null || minor <= 0) {
    throw new FinanceError("FINANCE_BAD_AMOUNT", `${decimal} is not a sum in ${currency}`);
  }
  return minor;
}
