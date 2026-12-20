import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Plus, Star } from "@phosphor-icons/react";
import type { Found, ProductView } from "../../shared/contract.ts";
import { macroText, numberText } from "../../shared/format.ts";

/** One food of a search, the whole line adds it */
export function FoodLine({
  food,
  favorite = false,
  onPick,
}: {
  food: Found | ProductView;
  favorite?: boolean;
  onPick: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const figures = macroText(
    { protein: food.protein ?? 0, fat: food.fat ?? 0, carbs: food.carbs ?? 0 },
    t,
  );
  return (
    <li>
      <button
        type="button"
        onClick={onPick}
        className="hover:bg-surface-warm focus-visible:ring-ring rounded-small flex w-full cursor-pointer items-center gap-3 px-2 py-2 text-left outline-none focus-visible:ring-2"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-1.5 text-[13px] font-medium">
            {favorite && (
              <Star
                weight="fill"
                className="text-accent-text size-3.5 shrink-0"
                aria-label={t("products.favorite")}
              />
            )}
            <span className="truncate">{food.name}</span>
            {food.brand && <span className="text-meta truncate text-xs">{food.brand}</span>}
          </span>
          <span className="text-muted-foreground font-mono text-[11px]">
            {t("unit.per100", { n: numberText(food.kcal, locale) })}, {figures}
          </span>
        </span>
        <Plus weight="bold" className="text-accent-text size-4 shrink-0" aria-hidden="true" />
      </button>
    </li>
  );
}
