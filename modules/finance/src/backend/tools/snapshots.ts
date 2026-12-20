import { z } from "zod";
import { CURRENCIES } from "../../shared/currencies.ts";
import {
  ACCOUNT_KINDS,
  CATEGORY_ICONS,
  CATEGORY_KINDS,
  OPERATION_KINDS,
  SOURCES,
} from "../../shared/kinds.ts";

/** what "Undo" reads back from the memory of the module */

export const AddedSnapshot = z.object({ id: z.uuid(), madeAccount: z.uuid().nullable() });

const Rule = z.object({ id: z.uuid(), pattern: z.string(), categoryId: z.uuid() });

const Operation = z.object({
  id: z.uuid(),
  kind: z.enum(OPERATION_KINDS),
  date: z.string(),
  time: z.string().nullable(),
  accountId: z.uuid(),
  amount: z.number(),
  toAccountId: z.uuid().nullable(),
  toAmount: z.number().nullable(),
  categoryId: z.uuid().nullable(),
  merchant: z.string(),
  note: z.string(),
  source: z.enum(SOURCES),
  receiptKey: z.string().nullable(),
  importId: z.uuid().nullable(),
  importKey: z.string().nullable(),
});

export const ChangedSnapshot = z.object({
  before: Operation,
  rule: z.object({ id: z.uuid(), replaced: Rule.nullable() }).nullable(),
});

export const AccountSnapshot = z.object({
  id: z.uuid(),
  before: z
    .object({
      id: z.uuid(),
      name: z.string(),
      kind: z.enum(ACCOUNT_KINDS),
      currency: z.enum(CURRENCIES),
      opening: z.number(),
      isDefault: z.boolean(),
      archived: z.boolean(),
    })
    .nullable(),
  wasDefault: z.uuid().nullable(),
});

export const CategorySnapshot = z.object({
  id: z.uuid(),
  before: z
    .object({
      id: z.uuid(),
      kind: z.enum(CATEGORY_KINDS),
      builtin: z.string().nullable(),
      name: z.string().nullable(),
      icon: z.enum(CATEGORY_ICONS),
      archived: z.boolean(),
    })
    .nullable(),
});

export const RuleSnapshot = z.object({
  id: z.uuid(),
  replaced: Rule.nullable(),
  applied: z.array(z.uuid()),
});

export const BudgetSnapshot = z.object({
  id: z.uuid(),
  before: z
    .object({
      id: z.uuid(),
      categoryId: z.uuid().nullable(),
      amount: z.number(),
      currency: z.enum(CURRENCIES),
    })
    .nullable(),
});

export const ImportSnapshot = z.object({ importId: z.uuid(), added: z.number() });
