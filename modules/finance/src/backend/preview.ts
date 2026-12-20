import { describeWhen, type OwnerContext, type ToolPreview } from "@mosaic/sdk";
import type { Currency } from "../shared/currencies.ts";
import type { OperationFields } from "./stores/operation-store.ts";
import { moneyText, wordsOf } from "./words.ts";

type Row = { label: string; value: string };

export interface Shown {
  fields: OperationFields;
  currency: Currency;
  accountName: string;
  target?: { name: string; currency: Currency } | undefined;
  categoryName?: string | undefined;
}

/** the card of one operation, the same for a new one, a change and a removal */
export function operationRows(shown: Shown, who: OwnerContext): ToolPreview {
  const words = wordsOf(who.locale);
  const { fields, currency, target } = shown;
  const rows: Row[] = [
    { label: words[fields.kind], value: moneyText(fields.amount, currency, who.locale) },
    { label: words.date, value: describeWhen(fields.date, who.timeZone, who.locale) },
    {
      label: words.account,
      value: target ? `${shown.accountName} → ${target.name}` : shown.accountName,
    },
  ];
  if (target && fields.toAmount !== null && target.currency !== currency) {
    rows.push({ label: words.sum, value: moneyText(fields.toAmount, target.currency, who.locale) });
  }
  if (fields.kind !== "transfer") {
    rows.push({ label: words.category, value: shown.categoryName ?? words.noCategory });
  }
  if (fields.merchant) rows.push({ label: words.merchant, value: fields.merchant });
  if (fields.note) rows.push({ label: words.note, value: fields.note });
  return { kind: "properties", rows };
}

export const summaryText = (text: string): ToolPreview => ({ kind: "summary", text });
