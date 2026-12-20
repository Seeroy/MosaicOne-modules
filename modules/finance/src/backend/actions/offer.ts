import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { nameOf } from "../../domain/categories.ts";
import { guessCategory } from "../../domain/rules.ts";
import { FinanceError } from "../../domain/errors.ts";
import { ReceiptDraft, type ReceiptInput } from "../../shared/input.ts";
import { amountOfMinor } from "../../shared/money.ts";
import type { Services } from "../services.ts";
import { baseCurrency } from "../settings.ts";
import type { Stores } from "../stores/index.ts";
import { wordsOf } from "../words.ts";
import { categoryNamed, openBook } from "./book.ts";
import { rememberOwner } from "./changed.ts";
import {
  type Added,
  chooseAccount,
  minorOf,
  pastDay,
  planAdd,
  writePlanned,
} from "./operations.ts";
import { mustReceipt, twinsOf } from "./receipt.ts";

export const RECEIPT_ENTITY = "receipt";

/** a receipt as the card of its draft shows it, everything the call left out filled in; writes nothing */
export async function receiptPayload(
  services: Services,
  who: OwnerContext,
  input: ReceiptInput,
): Promise<ReceiptDraft> {
  const receipt = input.qr === undefined ? null : mustReceipt(input.qr);
  const [book, base] = await Promise.all([openBook(services, who.userId), baseCurrency(services)]);
  const currency = receipt ? "RUB" : input.currency;
  const chosen = chooseAccount(book, { account: input.account, currency }, base, who.locale);
  const amount =
    receipt?.amount ?? (input.amount === undefined ? null : minorOf(input.amount, chosen.currency));
  if (amount === null) throw new FinanceError("FINANCE_BAD_AMOUNT", "give the total or the QR");
  const kind = receipt?.kind ?? "expense";
  const merchant = input.merchant ?? "";
  const category = input.category
    ? categoryNamed(book, input.category, kind)
    : guessCategory(
        { kind, merchant, ...(input.note && { words: input.note }) },
        book.categories,
        book.rules,
      );
  const time = receipt?.time ?? input.time;
  return ReceiptDraft.parse({
    amount: amountOfMinor(amount, chosen.currency),
    currency: chosen.currency,
    date: receipt?.date ?? pastDay(input.date, todayIn(who.timeZone, services.now())),
    ...(time && { time }),
    merchant,
    ...(category && { category: nameOf(category, who.locale) }),
    ...(chosen.account && { account: chosen.account.name }),
    ...(input.note && { note: input.note }),
    ...(input.qr && { qr: input.qr }),
  });
}

/** puts the receipt before the owner as a draft: nothing is spent until they save it */
export async function offerReceipt(
  services: Services,
  who: OwnerContext,
  input: ReceiptInput,
): Promise<{ draftId: string; payload: ReceiptDraft }> {
  const payload = await receiptPayload(services, who, input);
  if (payload.qr) {
    const { key } = mustReceipt(payload.qr);
    if (await services.operations.byReceipt(who.userId, key)) {
      throw new FinanceError("FINANCE_RECEIPT_RECORDED", wordsOf(who.locale).receiptKnown);
    }
  }
  await rememberOwner(services, who);
  const draft = await services.ctx.drafts.create({
    userId: who.userId,
    entity: RECEIPT_ENTITY,
    payload: JSON.parse(JSON.stringify(payload)),
  });
  return { draftId: draft.id, payload };
}

export async function evaluateReceipt(
  services: Services,
  who: OwnerContext,
  payload: ReceiptDraft,
): Promise<{ duplicateOf?: string; note?: string }> {
  const receipt = payload.qr ? mustReceipt(payload.qr) : null;
  const words = wordsOf(who.locale);
  const twins = await twinsOf(services, who.userId, {
    key: receipt?.key ?? null,
    date: payload.date,
    amount: minorOf(payload.amount, payload.currency),
    kind: receipt?.kind ?? "expense",
  });
  if (twins.sameReceipt) return { duplicateOf: twins.sameReceipt, note: words.receiptKnown };
  if (twins.looksLike) return { duplicateOf: twins.looksLike, note: words.receiptLooksLike };
  return {};
}

/** the owner's "Save": what they left on the card is written, the QR only says which receipt it is */
export async function commitReceipt(
  services: Services,
  who: OwnerContext,
  { qr, ...payload }: ReceiptDraft,
  stores: Stores,
): Promise<Added & { updated: boolean }> {
  const receipt = qr ? mustReceipt(qr) : null;
  const known = receipt ? await stores.operations.byReceipt(who.userId, receipt.key) : null;
  if (known) return { id: known, madeAccount: null, updated: true };
  const planned = await planAdd(
    services,
    who,
    { ...payload, kind: receipt?.kind ?? "expense" },
    stores,
  );
  planned.fields.source = "receipt";
  planned.fields.receiptKey = receipt?.key ?? null;
  await rememberOwner(services, who);
  return { ...(await writePlanned(stores, who.userId, planned)), updated: false };
}
