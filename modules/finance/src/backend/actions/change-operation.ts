import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { FinanceError } from "../../domain/errors.ts";
import type { Operation, Rule, Spent } from "../../domain/model.ts";
import { plain } from "../../domain/text.ts";
import type { ChangeInput } from "../../shared/input.ts";
import { MAX_PATTERN } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import type { OperationFields } from "../stores/operation-store.ts";
import { accountNamed, type Book, categoryNamed, openBook } from "./book.ts";
import { arriving, minorOf, mustOperation, pastDay } from "./operations.ts";

export interface Changed {
  before: Operation;
  /** the rule that "remember" wrote, and what it replaced */
  rule: { id: string; replaced: Rule | null } | null;
}

const fieldsOf = ({ id: _id, currency: _currency, ...fields }: Spent): OperationFields => fields;

function changedFields(
  services: Services,
  who: OwnerContext,
  book: Book,
  before: Spent,
  input: ChangeInput,
): OperationFields {
  const kind = input.kind ?? before.kind;
  const account = accountNamed(book, input.account ?? before.accountId);
  const sameCurrency = account.currency === before.currency;
  if (!sameCurrency && input.amount === undefined) {
    throw new FinanceError(
      "FINANCE_CURRENCY_MISMATCH",
      `${account.name} is in ${account.currency}, give the amount in it`,
    );
  }
  const amount =
    input.amount === undefined ? before.amount : minorOf(input.amount, account.currency);
  const fields: OperationFields = {
    ...fieldsOf(before),
    kind,
    accountId: account.id,
    amount,
    date:
      input.date === undefined
        ? before.date
        : pastDay(input.date, todayIn(who.timeZone, services.now())),
    time: input.time === undefined ? before.time : input.time,
    merchant: input.merchant ?? before.merchant,
    note: input.note ?? before.note,
  };
  if (kind === "transfer") {
    const target = input.toAccount ?? before.toAccountId;
    if (!target) throw new FinanceError("FINANCE_UNKNOWN_ACCOUNT", "name the account it went to");
    const to = accountNamed(book, target);
    const untouched =
      account.id !== to.id &&
      input.amount === undefined &&
      input.toAmount === undefined &&
      to.id === before.toAccountId &&
      before.toAmount !== null;
    const toAmount = untouched ? before.toAmount : arriving(account, to, amount, input.toAmount);
    return { ...fields, categoryId: null, toAccountId: to.id, toAmount };
  }
  // a category of the other direction does not follow an operation that changed it
  const kept = book.categories.find((item) => item.id === before.categoryId && item.kind === kind);
  const categoryId =
    input.category === undefined
      ? (kept?.id ?? null)
      : input.category === null
        ? null
        : categoryNamed(book, input.category, kind).id;
  return { ...fields, categoryId, toAccountId: null, toAmount: null };
}

export async function planChange(
  services: Services,
  who: OwnerContext,
  input: ChangeInput,
): Promise<{ before: Spent; fields: OperationFields; book: Book }> {
  const [before, book] = await Promise.all([
    mustOperation(services, who.userId, input.id),
    openBook(services, who.userId),
  ]);
  return { before, book, fields: changedFields(services, who, book, before, input) };
}

export async function changeOperation(
  services: Services,
  who: OwnerContext,
  input: ChangeInput,
): Promise<Changed> {
  const { before, fields, book } = await planChange(services, who, input);
  return services.atomic(async (stores) => {
    await stores.operations.update(who.userId, before.id, fields);
    const pattern = plain(fields.merchant).slice(0, MAX_PATTERN);
    let rule: Changed["rule"] = null;
    if (input.remember && fields.categoryId && pattern.length >= 2) {
      const replaced = book.rules.find((item) => item.pattern === pattern) ?? null;
      const { id } = await stores.rules.put(who.userId, pattern, fields.categoryId);
      rule = { id, replaced };
    }
    return { before: { ...fieldsOf(before), id: before.id }, rule };
  });
}

export async function undoChange(
  services: Services,
  userId: string,
  { before, rule }: Changed,
): Promise<void> {
  await services.atomic(async (stores) => {
    const { id, ...fields } = before;
    await stores.operations.update(userId, id, fields);
    if (!rule) return;
    if (rule.replaced) {
      await stores.rules.put(userId, rule.replaced.pattern, rule.replaced.categoryId);
    } else await stores.rules.remove(userId, rule.id);
  });
}
