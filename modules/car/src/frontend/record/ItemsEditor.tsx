import { useT } from "@mosaic/sdk/frontend";
import { FieldGroup } from "@mosaic/ui/components/field-group";
import { Button } from "@mosaic/ui/components/ui/button";
import { Plus } from "@phosphor-icons/react";
import { ITEM_KINDS } from "../../shared/kinds.ts";
import { ItemRow } from "./ItemRow.tsx";
import { blankItem, type ItemDraft } from "./items.ts";

/** the lines of a work order: works and parts, each with its price */
export function ItemsEditor({
  items,
  onChange,
  sign,
}: {
  items: readonly ItemDraft[];
  onChange: (items: ItemDraft[]) => void;
  sign: string;
}) {
  const t = useT();
  return (
    <section className="flex shrink-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1 px-1">
        <h3 className="mr-auto text-[17px] font-semibold">{t("form.lines")}</h3>
        {ITEM_KINDS.map((kind) => (
          <Button
            key={kind}
            variant="ghost"
            size="sm"
            onClick={() => onChange([...items, blankItem(kind)])}
          >
            <Plus aria-hidden="true" />
            {t(`itemKinds.${kind}`)}
          </Button>
        ))}
      </div>
      {items.length > 0 && (
        <FieldGroup>
          {items.map((item) => (
            <ItemRow
              key={item.key}
              item={item}
              sign={sign}
              onChange={(next) =>
                onChange(items.map((other) => (other.key === next.key ? next : other)))
              }
              onRemove={() => onChange(items.filter((other) => other.key !== item.key))}
            />
          ))}
        </FieldGroup>
      )}
    </section>
  );
}
