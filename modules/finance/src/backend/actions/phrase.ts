import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { type Phrase, parsePhrase } from "../../domain/phrase/parse.ts";
import { looksLikeFiscalQr } from "../../domain/receipt-qr.ts";
import { guessCategory } from "../../domain/rules.ts";
import type { OperationDraft, PhraseRead } from "../../shared/contract.ts";
import type { Currency } from "../../shared/currencies.ts";
import { FinanceError } from "../../domain/errors.ts";
import type { Services } from "../services.ts";
import { baseCurrency } from "../settings.ts";
import { type Book, openBook } from "./book.ts";
import { draftAccount, draftSum } from "./drafting.ts";
import { askModel } from "./model-answer.ts";
import { checked, choicesOf, ModelFields } from "./model-fields.ts";
import { chooseAccount } from "./operations.ts";
import { draftOfQr } from "./receipt.ts";

const SYSTEM = `You turn a short phrase about money into JSON and answer with the JSON alone.
Shape: {"kind": "expense"|"income", "amount": number, "currency"?: ISO code, "date"?: "YYYY-MM-DD", "time"?: "HH:mm",
"merchant"?: string, "category"?: one of the listed names, "account"?: one of the listed names, "note"?: string}
Put nothing the phrase does not say. If it is not about money spent or received, answer {}.`;

const EMPTY = { toAccountId: null, note: "", time: null, qr: null } as const;

function plainDraft(who: OwnerContext, phrase: Phrase, book: Book, base: Currency): OperationDraft {
  if (phrase.kind === "transfer") {
    const from = book.accounts.find((item) => item.id === phrase.fromId);
    const currency = phrase.currency ?? from?.currency ?? base;
    return {
      ...EMPTY,
      kind: "transfer",
      amount: draftSum(phrase.decimal, currency),
      currency,
      accountId: phrase.fromId,
      toAccountId: phrase.toId,
      categoryId: null,
      merchant: "",
      date: phrase.date,
    };
  }
  const chosen = chooseAccount(
    book,
    { account: phrase.accountId ?? undefined, currency: phrase.currency ?? undefined },
    base,
    who.locale,
  );
  const guess = guessCategory(
    { kind: phrase.kind, merchant: phrase.merchant },
    book.categories,
    book.rules,
  );
  return {
    ...EMPTY,
    kind: phrase.kind,
    amount: draftSum(phrase.decimal, chosen.currency),
    currency: chosen.currency,
    accountId: chosen.account?.id ?? null,
    categoryId: guess?.id ?? null,
    merchant: phrase.merchant,
    date: phrase.date,
  };
}

/** a transfer between currencies still has to ask how much arrived */
function isSettled(phrase: Phrase, book: Book): boolean {
  if (phrase.kind !== "transfer") return true;
  const currencyOf = (id: string) => book.accounts.find((item) => item.id === id)?.currency;
  return currencyOf(phrase.fromId) === currencyOf(phrase.toId);
}

/** words into a draft: a model is asked only about what the rules could not read */
export async function readPhrase(
  services: Services,
  who: OwnerContext,
  text: string,
): Promise<PhraseRead> {
  if (looksLikeFiscalQr(text)) {
    const { draft } = await draftOfQr(services, who, text);
    return { draft, plain: true };
  }
  const today = todayIn(who.timeZone, services.now());
  const [book, base] = await Promise.all([openBook(services, who.userId), baseCurrency(services)]);
  const phrase = parsePhrase(text, { today, accounts: book.accounts });
  if (phrase) return { draft: plainDraft(who, phrase, book, base), plain: isSettled(phrase, book) };
  const answer = await askModel(
    services,
    {
      userId: who.userId,
      role: "fast",
      system: SYSTEM,
      prompt: `Today is ${today}.\n${choicesOf(book, who.locale)}\n\nPhrase: ${text}`,
    },
    ModelFields,
  );
  if (answer.status !== "read") throw new FinanceError("FINANCE_NOT_UNDERSTOOD");
  const read = checked(answer.value, book, today);
  const { accountId, currency } = draftAccount(book, read, base);
  return {
    plain: false,
    draft: {
      ...EMPTY,
      kind: read.kind,
      amount: draftSum(read.amount, currency),
      currency,
      accountId,
      categoryId: read.category?.id ?? null,
      merchant: read.merchant,
      note: read.note,
      date: read.date,
      time: read.time,
    },
  };
}
