import type { OperationDraft, OperationView } from "../../shared/contract.ts";
import type { Currency } from "../../shared/currencies.ts";
import type { OperationKind } from "../../shared/kinds.ts";
import { amountOfMinor, decimalOfMinor, minorOfTyped } from "../../shared/money.ts";

/** the choice of a select that leaves the category to the rules */
export const AUTO = "auto";
export const NONE = "none";

/** the form as it is typed */
export interface Form {
  kind: OperationKind;
  amount: string;
  accountId: string;
  toAccountId: string;
  toAmount: string;
  category: string;
  date: string;
  time: string;
  merchant: string;
  note: string;
  remember: boolean;
}

export interface Currencies {
  from: Currency;
  to: Currency;
}

const typed = (minor: number | null, currency: Currency | null): string =>
  minor === null || currency === null ? "" : decimalOfMinor(minor, currency).replace(/\.00$/, "");

export const blankForm = (today: string, accountId: string): Form => ({
  kind: "expense",
  amount: "",
  accountId,
  toAccountId: "",
  toAmount: "",
  category: AUTO,
  date: today,
  time: "",
  merchant: "",
  note: "",
  remember: false,
});

export const formOfDraft = (draft: OperationDraft, fallbackAccount: string): Form => ({
  ...blankForm(draft.date, draft.accountId ?? fallbackAccount),
  kind: draft.kind,
  amount: typed(draft.amount, draft.currency),
  toAccountId: draft.toAccountId ?? "",
  category: draft.categoryId ?? AUTO,
  time: draft.time ?? "",
  merchant: draft.merchant,
  note: draft.note,
});

export const formOfSaved = (operation: OperationView): Form => ({
  kind: operation.kind,
  amount: typed(operation.amount, operation.currency),
  accountId: operation.accountId,
  toAccountId: operation.toAccountId ?? "",
  toAmount: typed(operation.toAmount, operation.toCurrency),
  category: operation.categoryId ?? NONE,
  date: operation.date,
  time: operation.time ?? "",
  merchant: operation.merchant,
  note: operation.note,
  remember: false,
});

export type Problem = "amount" | "date" | "account" | "toAccount" | "toAmount";

const sumOf = (text: string, currency: Currency): number | null => {
  const minor = minorOfTyped(text, currency);
  return minor === null || minor <= 0 ? null : amountOfMinor(minor, currency);
};

export function problemOf(form: Form, currencies: Currencies, today: string): Problem | null {
  if (sumOf(form.amount, currencies.from) === null) return "amount";
  if (form.date === "" || form.date > today) return "date";
  if (form.kind !== "transfer") return null;
  if (form.accountId === "") return "account";
  if (form.toAccountId === "" || form.toAccountId === form.accountId) return "toAccount";
  if (currencies.from !== currencies.to && sumOf(form.toAmount, currencies.to) === null) {
    return "toAmount";
  }
  return null;
}

export interface Call {
  tool: string;
  input: object;
}

/** a new operation as the form has it */
export function addCall(form: Form, currencies: Currencies, qr: string | null): Call {
  const amount = sumOf(form.amount, currencies.from);
  const when = { date: form.date, ...(form.time && { time: form.time }) };
  if (form.kind === "transfer") {
    const toAmount = currencies.from === currencies.to ? null : sumOf(form.toAmount, currencies.to);
    return {
      tool: "finance.transfer",
      input: {
        ...when,
        amount,
        from: form.accountId,
        to: form.toAccountId,
        ...(toAmount !== null && { toAmount }),
        ...(form.note && { note: form.note }),
      },
    };
  }
  return {
    tool: "finance.add",
    input: {
      ...when,
      kind: form.kind,
      amount,
      ...(form.accountId ? { account: form.accountId } : { currency: currencies.from }),
      ...(form.category !== AUTO && form.category !== NONE && { category: form.category }),
      ...(form.merchant && { merchant: form.merchant }),
      ...(form.note && { note: form.note }),
      ...(qr && { qr }),
    },
  };
}

/** only what was touched is sent, so a change never rewrites what the form merely showed */
export function changeCall(id: string, before: Form, form: Form, currencies: Currencies): Call {
  const moved = form.accountId !== before.accountId || form.kind !== before.kind;
  const led = moved || form.toAccountId !== before.toAccountId;
  // between currencies the hub cannot work out the arrived sum by itself
  const arrived = led || form.amount !== before.amount || form.toAmount !== before.toAmount;
  const input = {
    id,
    ...(form.kind !== before.kind && { kind: form.kind }),
    ...((form.amount !== before.amount || moved) && {
      amount: sumOf(form.amount, currencies.from),
    }),
    ...(form.accountId !== before.accountId && { account: form.accountId }),
    ...(form.kind === "transfer" && led && { toAccount: form.toAccountId }),
    ...(form.kind === "transfer" &&
      currencies.from !== currencies.to &&
      arrived && { toAmount: sumOf(form.toAmount, currencies.to) }),
    ...(form.category !== before.category && {
      category: form.category === NONE || form.category === AUTO ? null : form.category,
    }),
    ...(form.date !== before.date && { date: form.date }),
    ...(form.time !== before.time && { time: form.time || null }),
    ...(form.merchant !== before.merchant && { merchant: form.merchant }),
    ...(form.note !== before.note && { note: form.note }),
    ...(form.remember && { remember: true }),
  };
  return { tool: "finance.change", input };
}

/** what a phrase the rules were sure of writes without a form; null when something is still to be asked */
export function callOfDraft(draft: OperationDraft): Call | null {
  const { amount, currency, kind } = draft;
  if (draft.qr) return { tool: "finance.add", input: { qr: draft.qr, source: "phrase" } };
  if (amount === null || currency === null) return null;
  const sum = amountOfMinor(amount, currency);
  const when = { date: draft.date };
  if (kind === "transfer") {
    if (!draft.accountId || !draft.toAccountId) return null;
    const input = { ...when, amount: sum, from: draft.accountId, to: draft.toAccountId };
    return { tool: "finance.transfer", input };
  }
  return {
    tool: "finance.add",
    input: {
      ...when,
      kind,
      amount: sum,
      source: "phrase",
      ...(draft.accountId ? { account: draft.accountId } : { currency }),
      ...(draft.categoryId && { category: draft.categoryId }),
      ...(draft.merchant && { merchant: draft.merchant }),
    },
  };
}
