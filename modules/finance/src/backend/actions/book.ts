import { accountFor } from "../../domain/accounts.ts";
import type { Account, Category, Rule } from "../../domain/model.ts";
import { findCategory } from "../../domain/rules.ts";
import { FinanceError } from "../../domain/errors.ts";
import type { CategoryKind } from "../../shared/kinds.ts";
import type { Stores } from "../stores/index.ts";

/** what names in a call are looked up in */
export interface Book {
  accounts: Account[];
  categories: Category[];
  rules: Rule[];
}

export async function openBook(stores: Stores, userId: string): Promise<Book> {
  let categories = await stores.categories.list(userId);
  if (categories.length === 0) {
    await stores.categories.seed(userId);
    categories = await stores.categories.list(userId);
  }
  const [accounts, rules] = await Promise.all([
    stores.accounts.list(userId),
    stores.rules.list(userId),
  ]);
  return { accounts, categories, rules };
}

export function accountNamed(book: Book, named: string): Account {
  const found = accountFor(book.accounts, named);
  if (found) return found;
  const known = book.accounts.filter((item) => !item.archived).map((item) => item.name);
  throw new FinanceError(
    "FINANCE_UNKNOWN_ACCOUNT",
    `no account "${named}"; the accounts are: ${known.join(", ") || "none yet"}`,
  );
}

export function categoryNamed(book: Book, named: string, kind?: CategoryKind): Category {
  const found = findCategory(book.categories, named, kind);
  if (found) return found;
  throw new FinanceError(
    "FINANCE_UNKNOWN_CATEGORY",
    `no ${kind ? `${kind} ` : ""}category "${named}"; see finance.categories or create it`,
  );
}
