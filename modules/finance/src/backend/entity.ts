import { defineEntity, defineView, describeWhen, type UiNode } from "@mosaic/sdk";
import { ReceiptDraft } from "../shared/input.ts";
import { commitReceipt, evaluateReceipt, RECEIPT_ENTITY } from "./actions/offer.ts";
import { minorOf } from "./actions/operations.ts";
import type { FinanceDb } from "./db.ts";
import { CHANGED } from "./module.ts";
import type { Services } from "./services.ts";
import { createStores } from "./stores/index.ts";
import { moneyText, wordsOf } from "./words.ts";

const CARD = "finance.receipt-card";

export const receiptEntity = (services: Services) =>
  defineEntity<typeof ReceiptDraft, FinanceDb>({
    name: RECEIPT_ENTITY,
    title: { ru: "Расход по чеку", en: "Receipt expense" },
    schema: ReceiptDraft,
    card: CARD,
    events: { created: CHANGED },
    recordedAs: "finance.add",
    evaluate: (ctx, payload) => evaluateReceipt(services, ctx, payload),
    commit: async (ctx, payload, tx) => {
      const { id, updated } = await commitReceipt(services, ctx, payload, createStores(tx));
      return { id, updated };
    },
  });

export const receiptCard = () =>
  defineView({
    id: CARD,
    title: { ru: "Чек", en: "Receipt" },
    params: ReceiptDraft,
    load: async ({ params, ctx }) => ({ receipt: params, ctx }),
    render: ({ receipt, ctx }): UiNode => {
      const words = wordsOf(ctx.locale);
      const minor = minorOf(receipt.amount, receipt.currency);
      const items = [
        { label: words.date, value: describeWhen(receipt.date, ctx.timeZone, ctx.locale) },
        { label: words.account, value: receipt.account ?? words.mainAccount },
        { label: words.category, value: receipt.category ?? words.noCategory },
        ...(receipt.merchant ? [{ label: words.merchant, value: receipt.merchant }] : []),
        ...(receipt.note ? [{ label: words.note, value: receipt.note }] : []),
      ];
      return {
        type: "card",
        title: moneyText(minor, receipt.currency, ctx.locale),
        sub: words.expense,
        children: [{ type: "kv", items }],
      };
    },
  });
