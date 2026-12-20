import type { ItemView } from "../../shared/contract.ts";
import { RepairItem } from "../../shared/input.ts";
import type { ItemKind } from "../../shared/kinds.ts";
import { numberOf, typed } from "./draft.ts";

/** a line of a work order while it is typed */
export interface ItemDraft {
  key: string;
  kind: ItemKind;
  name: string;
  quantity: string;
  unitPrice: string;
}

export const blankItem = (kind: ItemKind): ItemDraft => ({
  key: crypto.randomUUID(),
  kind,
  name: "",
  quantity: "",
  unitPrice: "",
});

export const itemDrafts = (items: readonly ItemView[]): ItemDraft[] =>
  items.map((item) => ({
    key: crypto.randomUUID(),
    kind: item.kind,
    name: item.name,
    quantity: item.quantity === 1 ? "" : typed(item.quantity),
    unitPrice: typed(item.unitPrice),
  }));

/** the lines that have a name, null when one of them has a number that is not one */
export function itemsOf(drafts: readonly ItemDraft[]): RepairItem[] | null {
  const items: RepairItem[] = [];
  for (const draft of drafts.filter((item) => item.name.trim() !== "")) {
    const quantity = numberOf(draft.quantity);
    const unitPrice = numberOf(draft.unitPrice);
    const parsed = RepairItem.safeParse({
      kind: draft.kind,
      name: draft.name,
      ...(quantity !== null && { quantity }),
      ...(unitPrice !== null && { unitPrice }),
    });
    if (!parsed.success) return null;
    items.push(parsed.data);
  }
  return items;
}
