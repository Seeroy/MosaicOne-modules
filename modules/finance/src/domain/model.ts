import type { Currency } from "../shared/currencies.ts";
import type {
  AccountKind,
  CategoryIcon,
  CategoryKind,
  OperationKind,
  Source,
} from "../shared/kinds.ts";

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  currency: Currency;
  opening: number;
  isDefault: boolean;
  archived: boolean;
}

export interface Category {
  id: string;
  kind: CategoryKind;
  builtin: string | null;
  /** the owner's own name, null while a category the package brought keeps its own */
  name: string | null;
  icon: CategoryIcon;
  archived: boolean;
}

export interface Rule {
  id: string;
  pattern: string;
  categoryId: string;
}

export interface Operation {
  id: string;
  kind: OperationKind;
  date: string;
  time: string | null;
  accountId: string;
  /** minor units of the account's currency, always above zero */
  amount: number;
  toAccountId: string | null;
  toAmount: number | null;
  categoryId: string | null;
  merchant: string;
  note: string;
  source: Source;
  receiptKey: string | null;
  importId: string | null;
  importKey: string | null;
}

export interface Budget {
  id: string;
  /** null for all spending */
  categoryId: string | null;
  amount: number;
  currency: Currency;
}

/** an operation with the currency of its account, which is what every sum needs */
export interface Spent extends Operation {
  currency: Currency;
}
