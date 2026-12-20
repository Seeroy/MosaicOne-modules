import type { Kysely } from "kysely";
import type { FinanceDb } from "../db.ts";
import { createAccountStore } from "./account-store.ts";
import { createBudgetStore } from "./budget-store.ts";
import { createCategoryStore } from "./category-store.ts";
import { createExternalStore } from "./external-store.ts";
import { createImportStore } from "./import-store.ts";
import { createOperationStore } from "./operation-store.ts";
import { createRuleStore } from "./rule-store.ts";

export const createStores = (db: Kysely<FinanceDb>) => ({
  accounts: createAccountStore(db),
  categories: createCategoryStore(db),
  rules: createRuleStore(db),
  operations: createOperationStore(db),
  budgets: createBudgetStore(db),
  imports: createImportStore(db),
  external: createExternalStore(db),
});

export type Stores = ReturnType<typeof createStores>;
