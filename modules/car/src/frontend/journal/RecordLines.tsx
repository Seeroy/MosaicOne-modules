import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ListCard } from "@mosaic/ui/components/list-card";
import type { ItemView } from "../../shared/contract.ts";
import { ITEM_KINDS } from "../../shared/kinds.ts";
import { money } from "../common/format.ts";
import { LineGroup } from "./LineGroup.tsx";

/** the lines of a work order, works apart from parts, and what was paid */
export function RecordLines({
  items,
  total,
  currency,
}: {
  items: readonly ItemView[];
  total: number | null;
  currency: string;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <section className="flex shrink-0 flex-col gap-2">
      <h3 className="px-1 text-[17px] font-semibold">{t("form.lines")}</h3>
      <ListCard>
        {ITEM_KINDS.map((kind) => (
          <LineGroup
            key={kind}
            kind={kind}
            items={items.filter((item) => item.kind === kind)}
            currency={currency}
          />
        ))}
        {total !== null && (
          <div className="flex items-baseline justify-between gap-4 px-4 py-3.5 text-[15px] font-semibold">
            <span>{t("form.paid")}</span>
            <span className="tabular-nums">{money(total, currency, locale)}</span>
          </div>
        )}
      </ListCard>
    </section>
  );
}
