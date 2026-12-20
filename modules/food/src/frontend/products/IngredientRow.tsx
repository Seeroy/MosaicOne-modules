import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { X } from "@phosphor-icons/react";
import { numberText } from "../../shared/format.ts";
import type { IngredientForm } from "./product-form.ts";

export function IngredientRow({
  item,
  onChange,
  onRemove,
}: {
  item: IngredientForm;
  onChange: (item: IngredientForm) => void;
  onRemove: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <li className="flex items-center gap-2 py-2">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13px]">{item.name}</span>
        <span className="text-muted-foreground font-mono text-[11px]">
          {t("unit.per100", { n: numberText(item.per100.kcal, locale) })}
        </span>
      </span>
      <Input
        inputMode="decimal"
        className="w-24 font-mono tabular-nums"
        aria-label={t("product.gramsOf", { name: item.name })}
        value={item.grams}
        onChange={(event) => onChange({ ...item, grams: event.target.value })}
      />
      <span className="text-meta text-xs">{t("unit.g")}</span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("item.remove", { name: item.name })}
        onClick={onRemove}
      >
        <X aria-hidden="true" />
      </Button>
    </li>
  );
}
