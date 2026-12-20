import { numberOf, type DraftPatch, type RecordDraft, typed } from "./draft.ts";
import type { ItemDraft } from "./items.ts";

/** a counted sum of money as the field shows it: with both digits of the small change, if any */
const money = (value: number): string => {
  const cents = Math.round(value * 100) / 100;
  return typed(cents).includes(",") ? cents.toFixed(2).replace(".", ",") : typed(cents);
};

/** the draft after a change, with the total counted from litres and price until it is typed */
export function patched(draft: RecordDraft, patch: DraftPatch): RecordDraft {
  const next = { ...draft, ...patch };
  if (patch.cost !== undefined) return { ...next, costTouched: patch.cost !== "" };
  if (patch.liters === undefined && patch.price === undefined) return next;
  // a new price of a litre is a wish to count the total again
  if (next.costTouched && patch.price === undefined) return next;
  const liters = numberOf(next.liters);
  const price = numberOf(next.price);
  const total = liters && price ? money(liters * price) : "";
  return total === "" && next.costTouched ? next : { ...next, cost: total, costTouched: false };
}

/** the total of a work order follows its lines until it is typed */
export function withLines(draft: RecordDraft, items: readonly ItemDraft[]): RecordDraft {
  if (draft.costTouched) return draft;
  const total = items.reduce(
    (sum, item) => sum + (numberOf(item.unitPrice) || 0) * (numberOf(item.quantity) || 1),
    0,
  );
  return { ...draft, cost: total ? money(total) : "" };
}
