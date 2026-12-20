import { useT } from "@mosaic/sdk/frontend";
import { BigField } from "@mosaic/ui/components/big-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { X } from "@phosphor-icons/react";
import type { ItemDraft } from "./items.ts";

export function ItemRow({
  item,
  sign,
  onChange,
  onRemove,
}: {
  item: ItemDraft;
  sign: string;
  onChange: (item: ItemDraft) => void;
  onRemove: () => void;
}) {
  const t = useT();
  const kind = t(`itemKinds.${item.kind}`);
  return (
    <div className="divide-border flex min-w-0 items-stretch divide-x">
      <BigField
        className="flex-1"
        label={item.quantity === "" ? kind : `${kind}, ${t("form.times", { n: item.quantity })}`}
        placeholder={t(`form.${item.kind}Hint`)}
        maxLength={200}
        value={item.name}
        onChange={(name) => onChange({ ...item, name })}
      />
      <BigField
        className="w-32 shrink-0"
        label={t("items.price")}
        inputMode="decimal"
        unit={sign}
        placeholder="0"
        value={item.unitPrice}
        onChange={(unitPrice) => onChange({ ...item, unitPrice })}
      />
      <Button
        variant="ghost"
        size="icon"
        className="h-auto w-10 shrink-0 rounded-none"
        aria-label={t("items.remove")}
        onClick={onRemove}
      >
        <X />
      </Button>
    </div>
  );
}
