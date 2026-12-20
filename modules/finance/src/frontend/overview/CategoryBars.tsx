import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { ChartBarHorizontal } from "@phosphor-icons/react";
import { useState } from "react";
import type { Overview } from "../../shared/contract.ts";
import { CATEGORY_ICON } from "../common/category-icons.ts";
import { money } from "../common/format.ts";
import { SectionCard } from "../common/SectionCard.tsx";

const SHOWN = 6;

/** Where the money went: one hue, the length says how much, each line opens its operations */
export function CategoryBars({
  overview,
  onOpen,
}: {
  overview: Overview;
  /** an id, or `none` for operations without a category */
  onOpen: (category: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const [all, setAll] = useState(false);
  const shares = overview.byCategory;
  const top = shares[0]?.amount ?? 0;
  return (
    <SectionCard icon={ChartBarHorizontal} title={t("categories.spending")}>
      {shares.length === 0 && (
        <p className="text-muted-foreground text-sm">{t("chart.noSpending")}</p>
      )}
      <ul className="flex flex-col">
        {shares.slice(0, all ? shares.length : SHOWN).map((share) => {
          const IconComponent = CATEGORY_ICON[share.icon];
          return (
            <li key={share.categoryId ?? "none"}>
              <button
                type="button"
                onClick={() => onOpen(share.categoryId ?? "none")}
                className="hover:bg-surface-warm focus-visible:ring-ring rounded-small flex min-h-11 w-full cursor-pointer flex-col justify-center gap-1 px-1 py-1.5 text-left outline-none focus-visible:ring-2"
              >
                <span className="flex items-center gap-2 text-sm">
                  <IconComponent
                    weight="duotone"
                    className="text-accent-text size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate">{share.name}</span>
                  <span className="font-mono tabular-nums">
                    {money(share.amount, overview.base, locale)}
                  </span>
                </span>
                <span aria-hidden="true" className="bg-track block h-1.5 rounded-full">
                  <span
                    className="bg-chart block h-full rounded-full"
                    style={{ width: `${top === 0 ? 0 : Math.max(1, (share.amount / top) * 100)}%` }}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {shares.length > SHOWN && (
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setAll(!all)}>
          {all ? t("less") : t("categories.more", { n: shares.length - SHOWN })}
        </Button>
      )}
    </SectionCard>
  );
}
