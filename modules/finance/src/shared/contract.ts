import { z } from "zod";
import { CURRENCIES } from "./currencies.ts";
import { ERROR_CODES } from "./errors.ts";
import {
  ACCOUNT_KINDS,
  BUDGET_LEVELS,
  CATEGORY_ICONS,
  CATEGORY_KINDS,
  OPERATION_KINDS,
  SOURCES,
} from "./kinds.ts";

// what the routes answer; sums are whole minor units of the currency beside them

const Currency = z.enum(CURRENCIES);
const Minor = z.number().int();

export const ErrorBodySchema = z.object({ code: z.enum(ERROR_CODES) });

export const AccountViewSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(ACCOUNT_KINDS),
  currency: Currency,
  opening: Minor,
  balance: Minor,
  /** the balance in the main currency, null while there is no rate */
  inBase: Minor.nullable(),
  operations: z.number().int(),
  isDefault: z.boolean(),
  archived: z.boolean(),
});
export type AccountView = z.infer<typeof AccountViewSchema>;

export const CategoryViewSchema = z.object({
  id: z.string(),
  kind: z.enum(CATEGORY_KINDS),
  name: z.string(),
  icon: z.enum(CATEGORY_ICONS),
  archived: z.boolean(),
});
export type CategoryView = z.infer<typeof CategoryViewSchema>;

export const RuleViewSchema = z.object({
  id: z.string(),
  pattern: z.string(),
  categoryId: z.string(),
});

export const BookSchema = z.object({
  today: z.string(),
  base: Currency,
  accounts: z.array(AccountViewSchema),
  categories: z.array(CategoryViewSchema),
  rules: z.array(RuleViewSchema),
  /** the sum of the open accounts in the main currency, without those that have no rate */
  total: Minor,
  /** currencies left out of sums because there is no rate */
  noRate: z.array(Currency),
  /** the day of the rates used, null when none were needed or known */
  ratesDay: z.string().nullable(),
});
export type Book = z.infer<typeof BookSchema>;

export const OperationViewSchema = z.object({
  id: z.string(),
  kind: z.enum(OPERATION_KINDS),
  date: z.string(),
  time: z.string().nullable(),
  amount: Minor,
  currency: Currency,
  accountId: z.string(),
  accountName: z.string(),
  toAccountId: z.string().nullable(),
  toAccountName: z.string().nullable(),
  toAmount: Minor.nullable(),
  toCurrency: Currency.nullable(),
  categoryId: z.string().nullable(),
  categoryName: z.string().nullable(),
  categoryIcon: z.enum(CATEGORY_ICONS).nullable(),
  merchant: z.string(),
  note: z.string(),
  source: z.enum(SOURCES),
});
export type OperationView = z.infer<typeof OperationViewSchema>;

export const OperationListSchema = z.object({
  operations: z.array(OperationViewSchema),
  total: z.number().int(),
});
export type OperationList = z.infer<typeof OperationListSchema>;

export const OperationDetailSchema = z.object({ operation: OperationViewSchema });

const ForeignSchema = z.object({ currency: Currency, amount: Minor });

export const CategoryShareSchema = z.object({
  categoryId: z.string().nullable(),
  name: z.string(),
  icon: z.enum(CATEGORY_ICONS),
  amount: Minor,
  count: z.number().int(),
});
export type CategoryShare = z.infer<typeof CategoryShareSchema>;

export const BudgetViewSchema = z.object({
  id: z.string(),
  categoryId: z.string().nullable(),
  name: z.string(),
  icon: z.enum(CATEGORY_ICONS),
  currency: Currency,
  limit: Minor,
  spent: Minor,
  percent: z.number().int(),
  level: z.enum(BUDGET_LEVELS),
  /** spending in currencies without a rate, which `spent` does not hold */
  unconverted: z.array(ForeignSchema),
});
export type BudgetView = z.infer<typeof BudgetViewSchema>;

export const BudgetsSchema = z.object({
  month: z.string(),
  budgets: z.array(BudgetViewSchema),
  /** the spending of the three months before, by category, to set a limit by */
  usual: z.array(z.object({ categoryId: z.string().nullable(), amount: Minor })),
});
export type Budgets = z.infer<typeof BudgetsSchema>;

export const DaySpentSchema = z.object({ date: z.string(), amount: Minor });
export type DaySpent = z.infer<typeof DaySpentSchema>;

export const MonthTotalSchema = z.object({ month: z.string(), expense: Minor, income: Minor });
export type MonthTotal = z.infer<typeof MonthTotalSchema>;

export const OverviewSchema = z.object({
  today: z.string(),
  month: z.string(),
  base: Currency,
  expense: Minor,
  income: Minor,
  /** the spending of the month before over as many days as have passed of this one */
  before: Minor,
  byCategory: z.array(CategoryShareSchema),
  byDay: z.array(DaySpentSchema),
  months: z.array(MonthTotalSchema),
  unconverted: z.array(ForeignSchema),
  budgets: z.array(BudgetViewSchema),
  recent: z.array(OperationViewSchema),
  ratesDay: z.string().nullable(),
});
export type Overview = z.infer<typeof OverviewSchema>;

export const OperationDraftSchema = z.object({
  kind: z.enum(OPERATION_KINDS),
  amount: Minor.nullable(),
  currency: Currency.nullable(),
  accountId: z.string().nullable(),
  toAccountId: z.string().nullable(),
  categoryId: z.string().nullable(),
  merchant: z.string(),
  note: z.string(),
  date: z.string(),
  time: z.string().nullable(),
  qr: z.string().nullable(),
});
export type OperationDraft = z.infer<typeof OperationDraftSchema>;

export const PhraseReadSchema = z.object({
  draft: OperationDraftSchema,
  /** true when the code was sure and no model was asked */
  plain: z.boolean(),
});
export type PhraseRead = z.infer<typeof PhraseReadSchema>;

export const ReceiptReadSchema = z.object({
  draft: OperationDraftSchema,
  /** id of the operation this receipt already is, or of one that looks like it */
  sameReceipt: z.string().nullable(),
  looksLike: z.string().nullable(),
});
export type ReceiptRead = z.infer<typeof ReceiptReadSchema>;

const ROW_STATES = ["new", "same", "likely", "foreign"] as const;
export type RowState = (typeof ROW_STATES)[number];

export const PreviewRowSchema = z.object({
  index: z.number().int(),
  date: z.string(),
  time: z.string().nullable(),
  kind: z.enum(["expense", "income"]),
  amount: Minor,
  currency: Currency,
  description: z.string(),
  categoryId: z.string().nullable(),
  state: z.enum(ROW_STATES),
  /** the description reads like money moved between accounts */
  moved: z.boolean(),
});
export type PreviewRow = z.infer<typeof PreviewRowSchema>;

export const PreviewSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("columns"),
    /** the first lines of the file, for the owner to point at the columns */
    sample: z.array(z.array(z.string())),
    headerRow: z.number().int(),
  }),
  z.object({
    status: z.literal("rows"),
    importId: z.string(),
    currency: Currency,
    rows: z.array(PreviewRowSchema),
    /** lines of the file left out, by why */
    skipped: z.object({ failed: z.number().int(), unreadable: z.number().int() }),
    /** no sum carried a sign or a type, so the direction is the owner's choice */
    unsigned: z.boolean(),
  }),
]);
export type Preview = z.infer<typeof PreviewSchema>;

export const ImportViewSchema = z.object({
  id: z.string(),
  fileName: z.string(),
  accountName: z.string(),
  added: z.number().int(),
  status: z.enum(["applied", "reverted"]),
  /** on the owner's calendar */
  day: z.string(),
});
export type ImportView = z.infer<typeof ImportViewSchema>;

export const ImportListSchema = z.object({ imports: z.array(ImportViewSchema) });
