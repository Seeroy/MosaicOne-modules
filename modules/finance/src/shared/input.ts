import { z } from "zod";
import { CURRENCIES } from "./currencies.ts";
import { isDay, isTime } from "./days.ts";
import { ACCOUNT_KINDS, CATEGORY_ICONS, CATEGORY_KINDS, OPERATION_KINDS } from "./kinds.ts";
import {
  MAX_AMOUNT,
  MAX_FILE_BYTES,
  MAX_MERCHANT,
  MAX_NAME,
  MAX_NOTE,
  MAX_PATTERN,
  MAX_PHOTO_BYTES,
  MAX_PHRASE,
  MAX_QR,
  MAX_ROWS,
} from "./limits.ts";

export const Id = z.uuid();
export const Day = z.string().refine(isDay, "a calendar day, YYYY-MM-DD");
export const Month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "a month, YYYY-MM");
export const Time = z.string().refine(isTime, "a time of day, HH:mm");

export const Amount = z
  .number()
  .positive()
  .max(MAX_AMOUNT)
  .describe("The sum in whole units of the currency, such as 250 or 99.9");
export const CurrencyCode = z.enum(CURRENCIES).describe("ISO 4217 code, such as RUB or USD");

const AccountName = z
  .string()
  .trim()
  .min(1)
  .max(MAX_NAME)
  .describe("An account of the owner: its name or id");
const CategoryName = z
  .string()
  .trim()
  .min(1)
  .max(MAX_NAME)
  .describe("A category: its name or id, from finance.categories");
const Merchant = z.string().trim().max(MAX_MERCHANT).describe("Where or what, such as a shop");
const Note = z.string().trim().max(MAX_NOTE);
const Qr = z
  .string()
  .trim()
  .min(10)
  .max(MAX_QR)
  .describe("The text of the QR code of a Russian receipt, `t=...&s=...&fn=...&i=...&fp=...`");

export const AddInput = z.object({
  kind: z.enum(["expense", "income"]).default("expense"),
  amount: Amount.optional().describe("Left out only when `qr` carries it"),
  currency: CurrencyCode.optional(),
  account: AccountName.optional(),
  category: CategoryName.optional(),
  merchant: Merchant.optional(),
  note: Note.optional(),
  date: Day.optional().describe("The owner's day, today when left out"),
  time: Time.optional(),
  qr: Qr.optional(),
  source: z.enum(["manual", "phrase"]).optional().describe("Leave out"),
});
export type AddInput = z.output<typeof AddInput>;

export const TransferInput = z.object({
  amount: Amount.describe("What left the first account"),
  from: AccountName,
  to: AccountName,
  toAmount: Amount.optional().describe("What arrived, needed when the currencies differ"),
  date: Day.optional(),
  time: Time.optional(),
  note: Note.optional(),
});
export type TransferInput = z.output<typeof TransferInput>;

export const ChangeInput = z.object({
  id: Id,
  kind: z.enum(OPERATION_KINDS).optional(),
  amount: Amount.optional(),
  account: AccountName.optional(),
  toAccount: AccountName.optional(),
  toAmount: Amount.optional(),
  category: CategoryName.nullable().optional().describe("null leaves it without a category"),
  merchant: Merchant.optional(),
  note: Note.optional(),
  date: Day.optional(),
  time: Time.nullable().optional(),
  remember: z
    .boolean()
    .optional()
    .describe("Make a rule: this merchant goes to this category from now on"),
});
export type ChangeInput = z.output<typeof ChangeInput>;

export const RemoveInput = z.object({ id: Id });

export const SaveAccountInput = z.object({
  id: Id.optional().describe("Left out for a new account"),
  name: z.string().trim().min(1).max(MAX_NAME).optional(),
  kind: z.enum(ACCOUNT_KINDS).optional(),
  currency: CurrencyCode.optional(),
  openingBalance: z
    .number()
    .min(-MAX_AMOUNT)
    .max(MAX_AMOUNT)
    .optional()
    .describe("What was on it before the first operation"),
  isDefault: z.boolean().optional().describe("Used when no account is named"),
  archived: z.boolean().optional(),
});
export type SaveAccountInput = z.output<typeof SaveAccountInput>;

export const SaveCategoryInput = z.object({
  id: Id.optional(),
  name: z.string().trim().min(1).max(MAX_NAME).optional(),
  kind: z.enum(CATEGORY_KINDS).optional(),
  icon: z.enum(CATEGORY_ICONS).optional(),
  archived: z.boolean().optional(),
});
export type SaveCategoryInput = z.output<typeof SaveCategoryInput>;

export const SaveRuleInput = z.object({
  pattern: z
    .string()
    .trim()
    .min(2)
    .max(MAX_PATTERN)
    .describe("A part of the name of the merchant, such as `acme market`"),
  category: CategoryName,
  applyToUncategorized: z
    .boolean()
    .optional()
    .describe("Also give the category to matching operations that have none"),
});
export type SaveRuleInput = z.output<typeof SaveRuleInput>;

export const SaveBudgetInput = z.object({
  category: CategoryName.nullable()
    .optional()
    .describe("An expense category; left out or null for all spending"),
  amount: Amount.describe("The limit of a calendar month"),
  currency: CurrencyCode.optional(),
});
export type SaveBudgetInput = z.output<typeof SaveBudgetInput>;

export const ReceiptInput = z.object({
  qr: Qr.optional(),
  amount: Amount.optional().describe("The total of the receipt"),
  currency: CurrencyCode.optional(),
  date: Day.optional(),
  time: Time.optional(),
  merchant: Merchant.optional(),
  category: CategoryName.optional(),
  account: AccountName.optional(),
  note: Note.optional().describe("What was bought, short"),
});
export type ReceiptInput = z.output<typeof ReceiptInput>;

export const ReceiptDraft = z.object({
  amount: Amount,
  currency: CurrencyCode,
  date: Day,
  time: Time.optional(),
  merchant: Merchant.default(""),
  category: CategoryName.optional(),
  account: AccountName.optional(),
  note: Note.optional(),
  qr: Qr.optional(),
});
export type ReceiptDraft = z.output<typeof ReceiptDraft>;

export const ApplyImportInput = z.object({
  importId: Id,
  include: z
    .array(z.number().int().min(0).max(MAX_ROWS))
    .max(MAX_ROWS)
    .optional()
    .describe("Row numbers to add, the new ones when left out"),
  categories: z
    .record(z.string(), Id.nullable())
    .optional()
    .describe("Categories chosen for rows, by row number"),
});
export type ApplyImportInput = z.output<typeof ApplyImportInput>;

export const ColumnMapping = z.object({
  headerRow: z.number().int().min(-1).max(MAX_ROWS),
  date: z.number().int().min(0),
  amount: z.number().int().min(0).optional(),
  debit: z.number().int().min(0).optional(),
  credit: z.number().int().min(0).optional(),
  description: z.number().int().min(0).optional(),
});
export type ColumnMapping = z.output<typeof ColumnMapping>;

const base64Length = (bytes: number): number => Math.ceil(bytes / 3) * 4;

export const PreviewBody = z.object({
  fileName: z.string().trim().min(1).max(200),
  data: z.string().max(base64Length(MAX_FILE_BYTES) + 4),
  accountId: Id,
  mapping: ColumnMapping.optional(),
  /** how a file whose sums carry no sign is read */
  unsigned: z.enum(["expense", "income"]).optional(),
});
export type PreviewBody = z.output<typeof PreviewBody>;

export const PhraseBody = z.object({ text: z.string().trim().min(1).max(MAX_PHRASE) });

export const PhotoBody = z.object({
  mime: z.enum(["image/jpeg", "image/png", "image/webp"]),
  data: z
    .string()
    .min(1)
    .max(base64Length(MAX_PHOTO_BYTES) + 4),
});
export type PhotoBody = z.output<typeof PhotoBody>;

export const QrBody = z.object({ qr: Qr });
