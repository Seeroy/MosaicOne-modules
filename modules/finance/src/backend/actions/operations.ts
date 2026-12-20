import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { accountOfCurrency } from "../../domain/accounts.ts";
import type { Account, Spent } from "../../domain/model.ts";
import { readFiscalQr } from "../../domain/receipt-qr.ts";
import { guessCategory } from "../../domain/rules.ts";
import type { Currency } from "../../shared/currencies.ts";
import { FinanceError } from "../../domain/errors.ts";
import type { AddInput, TransferInput } from "../../shared/input.ts";
import { minorOfAmount } from "../../shared/money.ts";
import type { Services } from "../services.ts";
import { baseCurrency } from "../settings.ts";
import type { OperationFields } from "../stores/operation-store.ts";
import type { Stores } from "../stores/index.ts";
import { wordsOf } from "../words.ts";
import { accountNamed, type Book, categoryNamed, openBook } from "./book.ts";

export function minorOf(amount: number, currency: Currency): number {
  const minor = minorOfAmount(amount, currency);
  if (minor === null || minor === 0) {
    throw new FinanceError("FINANCE_BAD_AMOUNT", `${amount} is not a sum in ${currency}`);
  }
  return minor;
}

export async function mustOperation(
  services: Pick<Services, "operations">,
  userId: string,
  id: string,
): Promise<Spent> {
  const found = await services.operations.get(userId, id);
  if (!found) throw new FinanceError("FINANCE_NOT_FOUND", `no operation ${id}`);
  return found;
}

export function pastDay(date: string | undefined, today: string): string {
  if (date === undefined) return today;
  if (date > today) throw new FinanceError("FINANCE_BAD_DATE", `${date} is after today ${today}`);
  return date;
}

export interface Chosen {
  currency: Currency;
  /** null while the account is only to be made */
  account: Account | null;
  name: string;
}

/** the account money goes to: the named one, else the usual one of the currency, else a first one */
export function chooseAccount(
  book: Book,
  wanted: { account?: string | undefined; currency?: Currency | undefined },
  base: Currency,
  locale: string,
): Chosen {
  if (wanted.account !== undefined) {
    const account = accountNamed(book, wanted.account);
    if (wanted.currency && wanted.currency !== account.currency) {
      throw new FinanceError(
        "FINANCE_CURRENCY_MISMATCH",
        `${account.name} is kept in ${account.currency}, not ${wanted.currency}`,
      );
    }
    return { currency: account.currency, account, name: account.name };
  }
  const usual = book.accounts.find((item) => item.isDefault && !item.archived);
  const currency = wanted.currency ?? usual?.currency ?? base;
  const account = accountOfCurrency(book.accounts, currency);
  if (account) return { currency, account, name: account.name };
  const words = wordsOf(locale);
  if (book.accounts.length === 0) return { currency, account: null, name: words.mainAccount };
  throw new FinanceError(
    "FINANCE_CURRENCY_MISMATCH",
    `there is no account in ${currency}, add one with finance.save_account`,
  );
}

export interface Planned {
  fields: OperationFields;
  chosen: Chosen;
  book: Book;
}

/** the operation a call asks for, with nothing written */
export async function planAdd(
  services: Services,
  who: OwnerContext,
  input: AddInput,
  stores: Stores = services,
): Promise<Planned> {
  const today = todayIn(who.timeZone, services.now());
  const receipt = input.qr === undefined ? null : readFiscalQr(input.qr);
  if (input.qr !== undefined && !receipt) throw new FinanceError("FINANCE_BAD_QR");
  if (receipt && (await stores.operations.byReceipt(who.userId, receipt.key))) {
    throw new FinanceError("FINANCE_RECEIPT_RECORDED", "this receipt is in the journal already");
  }
  const book = await openBook(stores, who.userId);
  const base = await baseCurrency(services);
  const currency = receipt ? "RUB" : input.currency;
  const chosen = chooseAccount(book, { account: input.account, currency }, base, who.locale);
  const kind = receipt?.kind ?? input.kind;
  const merchant = input.merchant ?? "";
  const category =
    input.category === undefined
      ? guessCategory(
          { kind, merchant, ...(input.note && { words: input.note }) },
          book.categories,
          book.rules,
        )
      : categoryNamed(book, input.category, kind);
  const amount = receipt?.amount ?? (input.amount && minorOf(input.amount, chosen.currency));
  if (!amount) throw new FinanceError("FINANCE_BAD_AMOUNT", "say how much");
  return {
    book,
    chosen,
    fields: {
      kind,
      date: receipt ? receipt.date : pastDay(input.date, today),
      time: receipt?.time ?? input.time ?? null,
      accountId: chosen.account?.id ?? "",
      amount,
      toAccountId: null,
      toAmount: null,
      categoryId: category?.id ?? null,
      merchant,
      note: input.note ?? "",
      source: receipt ? "receipt" : (input.source ?? "manual"),
      receiptKey: receipt?.key ?? null,
      importId: null,
      importKey: null,
    },
  };
}

export interface Added {
  id: string;
  /** an account that did not exist before the operation */
  madeAccount: string | null;
}

/** writes what was planned, making the first account on the way */
export async function writePlanned(
  stores: Stores,
  userId: string,
  { fields, chosen, book }: Planned,
): Promise<Added> {
  let madeAccount: string | null = null;
  let accountId = fields.accountId;
  if (!chosen.account) {
    const account = await stores.accounts.insert(userId, {
      name: chosen.name,
      kind: "card",
      currency: chosen.currency,
      opening: 0,
      isDefault: !book.accounts.some((item) => item.isDefault),
      archived: false,
    });
    madeAccount = account.id;
    accountId = account.id;
  }
  const id = await stores.operations.insert(userId, { ...fields, accountId });
  return { id, madeAccount };
}

export async function addOperation(
  services: Services,
  who: OwnerContext,
  input: AddInput,
): Promise<Added> {
  return services.atomic(async (stores) =>
    writePlanned(stores, who.userId, await planAdd(services, who, input, stores)),
  );
}

export async function undoAdd(services: Services, userId: string, done: Added): Promise<void> {
  await services.atomic(async (stores) => {
    await stores.operations.remove(userId, done.id);
    const { madeAccount } = done;
    if (!madeAccount) return;
    const used = (await stores.accounts.movements(userId)).has(madeAccount);
    if (!used) await stores.accounts.remove(userId, madeAccount);
  });
}

/** what arrives: told, or the same sum where both accounts are kept in one currency */
export function arriving(
  from: Account,
  to: Account,
  amount: number,
  toAmount: number | undefined,
): number {
  if (from.id === to.id) throw new FinanceError("FINANCE_SAME_ACCOUNT");
  if (toAmount !== undefined) return minorOf(toAmount, to.currency);
  if (from.currency === to.currency) return amount;
  throw new FinanceError(
    "FINANCE_TO_AMOUNT_NEEDED",
    `${from.name} is in ${from.currency} and ${to.name} in ${to.currency}, say how much arrived`,
  );
}

export async function planTransfer(
  services: Services,
  who: OwnerContext,
  input: TransferInput,
): Promise<{ fields: OperationFields; from: Account; to: Account }> {
  const book = await openBook(services, who.userId);
  const from = accountNamed(book, input.from);
  const to = accountNamed(book, input.to);
  const amount = minorOf(input.amount, from.currency);
  const fields: OperationFields = {
    kind: "transfer",
    date: pastDay(input.date, todayIn(who.timeZone, services.now())),
    time: input.time ?? null,
    accountId: from.id,
    amount,
    toAccountId: to.id,
    toAmount: arriving(from, to, amount, input.toAmount),
    categoryId: null,
    merchant: "",
    note: input.note ?? "",
    source: "manual",
    receiptKey: null,
    importId: null,
    importKey: null,
  };
  return { fields, from, to };
}

export async function addTransfer(
  services: Services,
  who: OwnerContext,
  input: TransferInput,
): Promise<Added> {
  const { fields } = await planTransfer(services, who, input);
  return { id: await services.operations.insert(who.userId, fields), madeAccount: null };
}

export async function removeOperation(
  services: Services,
  userId: string,
  id: string,
): Promise<void> {
  await mustOperation(services, userId, id);
  await services.operations.remove(userId, id);
}
