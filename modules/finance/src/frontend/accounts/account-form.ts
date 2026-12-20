import type { AccountView, Book } from "../../shared/contract.ts";
import type { Currency } from "../../shared/currencies.ts";
import type { AccountKind } from "../../shared/kinds.ts";
import { amountOfMinor, decimalOfMinor, minorOfTyped } from "../../shared/money.ts";

export interface AccountForm {
  name: string;
  kind: AccountKind;
  currency: Currency;
  opening: string;
  isDefault: boolean;
  archived: boolean;
}

export const accountForm = (account: AccountView | undefined, book: Book): AccountForm => ({
  name: account?.name ?? "",
  kind: account?.kind ?? "card",
  currency: account?.currency ?? book.base,
  opening:
    account && account.opening !== 0
      ? decimalOfMinor(account.opening, account.currency).replace(/\.00$/, "")
      : "",
  isDefault: account?.isDefault ?? book.accounts.length === 0,
  archived: account?.archived ?? false,
});

const openingOf = (form: AccountForm): number | null =>
  form.opening.trim() === "" ? 0 : minorOfTyped(form.opening, form.currency);

export type AccountProblem = "name" | "taken" | "opening";

export function accountProblem(
  form: AccountForm,
  id: string | undefined,
  book: Book,
): AccountProblem | null {
  const name = form.name.trim().toLocaleLowerCase();
  if (name === "") return "name";
  if (book.accounts.some((item) => item.id !== id && item.name.toLocaleLowerCase() === name)) {
    return "taken";
  }
  return openingOf(form) === null ? "opening" : null;
}

export const accountInput = (form: AccountForm, id: string | undefined): object => ({
  ...(id && { id }),
  name: form.name.trim(),
  kind: form.kind,
  currency: form.currency,
  openingBalance: amountOfMinor(openingOf(form) ?? 0, form.currency),
  isDefault: form.isDefault,
  archived: form.archived,
});
