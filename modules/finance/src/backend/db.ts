import type { ColumnType, Generated } from "kysely";
import type { Currency } from "../shared/currencies.ts";
import type {
  AccountKind,
  CategoryIcon,
  CategoryKind,
  OperationKind,
  Source,
} from "../shared/kinds.ts";
import type { StatementRow } from "../domain/statement/rows.ts";

// int8 arrives as text and is written from a safe integer
type Minor = ColumnType<string | number, number, number>;
type MaybeMinor = ColumnType<string | number | null, number | null, number | null>;

export interface KeptRow extends StatementRow {
  key: string;
}

export interface FinanceDb {
  account: {
    id: Generated<string>;
    user_id: string;
    name: string;
    kind: AccountKind;
    currency: Currency;
    opening: Minor;
    is_default: boolean;
    archived: boolean;
    created_at: Generated<Date>;
  };
  category: {
    id: Generated<string>;
    user_id: string;
    kind: CategoryKind;
    builtin: string | null;
    name: string | null;
    icon: CategoryIcon;
    archived: boolean;
    created_at: Generated<Date>;
  };
  rule: {
    id: Generated<string>;
    user_id: string;
    pattern: string;
    category_id: string;
    created_at: Generated<Date>;
  };
  operation: {
    id: Generated<string>;
    user_id: string;
    kind: OperationKind;
    day: string;
    time: string | null;
    account_id: string;
    amount: Minor;
    to_account_id: string | null;
    to_amount: MaybeMinor;
    category_id: string | null;
    merchant: string;
    note: string;
    source: Source;
    receipt_key: string | null;
    import_id: string | null;
    import_key: string | null;
    created_at: Generated<Date>;
  };
  statement_import: {
    id: Generated<string>;
    user_id: string;
    account_id: string;
    file_name: string;
    rows: ColumnType<KeptRow[], string, string>;
    status: ColumnType<
      "preview" | "applied" | "reverted",
      "preview" | "applied" | "reverted" | undefined,
      "preview" | "applied" | "reverted"
    >;
    added: Generated<number>;
    created_at: Generated<Date>;
    applied_at: ColumnType<Date | null, Date | null | undefined, Date | null>;
  };
  budget: {
    id: Generated<string>;
    user_id: string;
    category_id: string | null;
    amount: Minor;
    currency: Currency;
    created_at: Generated<Date>;
  };
  external_expense: {
    user_id: string;
    key: string;
    operation_id: string;
    created_at: Generated<Date>;
  };
  budget_notice: {
    user_id: string;
    budget_id: string;
    month: string;
    threshold: number;
  };
}
