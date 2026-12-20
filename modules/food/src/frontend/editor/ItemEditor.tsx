import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Badge } from "@mosaic/ui/components/ui/badge";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { X } from "@phosphor-icons/react";
import { MAX_NAME } from "../../shared/limits.ts";
import { NumberField } from "../common/NumberField.tsx";
import { FIGURES, type ItemForm, withFigure, withWeight } from "./meal-form.ts";

/** One food of a meal: another weight carries the figures along */
export function ItemEditor({
  item,
  onChange,
  onRemove,
}: {
  item: ItemForm;
  onChange: (item: ItemForm) => void;
  onRemove: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <li className="border-border rounded-control flex flex-col gap-2 border p-3">
      <div className="flex items-center gap-2">
        <Input
          aria-label={t("item.name")}
          placeholder={t("item.name")}
          maxLength={MAX_NAME}
          value={item.name}
          onChange={(event) => onChange({ ...item, name: event.target.value })}
        />
        {item.estimated && <Badge variant="secondary">{t("item.estimate")}</Badge>}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("item.remove", { name: item.name })}
          onClick={onRemove}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        <NumberField
          label={t("item.grams")}
          value={item.grams}
          onChange={(value) => onChange(withWeight(item, value, locale))}
        />
        {FIGURES.map((name) => (
          <NumberField
            key={name}
            label={t(name === "kcal" ? "unit.kcal" : `macro.${name}`)}
            value={item[name]}
            onChange={(value) => onChange(withFigure(item, name, value))}
          />
        ))}
      </div>
    </li>
  );
}
