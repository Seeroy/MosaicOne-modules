import { useLocale, useT } from "@mosaic/sdk/frontend";
import type { ItemView } from "../../shared/contract.ts";
import type { ItemKind } from "../../shared/kinds.ts";
import { money, number } from "../common/format.ts";

export function LineGroup({
  kind,
  items,
  currency,
}: {
  kind: ItemKind;
  items: readonly ItemView[];
  currency: string;
}) {
  const t = useT();
  const locale = useLocale();
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-2.5 px-4 py-3">
      <h4 className="text-meta text-xs font-medium uppercase">{t(`itemGroups.${kind}`)}</h4>
      <ul className="flex flex-col gap-2">
        {items.map((item, index) => (
          // lines have no id of their own and the list is never reordered
          <li key={`${index}-${item.name}`} className="flex items-baseline gap-3 text-sm">
            <span className="min-w-0 flex-1 break-words">
              {item.name}
              {item.quantity !== 1 && (
                <span className="text-meta">
                  {" "}
                  {t("form.times", { n: number(item.quantity, locale, 2) })}
                </span>
              )}
            </span>
            {item.unitPrice !== null && (
              <span className="shrink-0 font-medium tabular-nums">
                {money(item.unitPrice * item.quantity, currency, locale)}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
