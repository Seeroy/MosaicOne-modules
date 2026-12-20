import { useT } from "@mosaic/sdk/frontend";
import type { MealView } from "../../shared/contract.ts";
import { gramsText, kcalText, macroText } from "../../shared/format.ts";

export function MealRow({ meal, onOpen }: { meal: MealView; onOpen: () => void }) {
  const t = useT();
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="hover:bg-surface-warm focus-visible:ring-ring rounded-small flex w-full cursor-pointer items-start gap-3 px-2 py-2.5 text-left outline-none focus-visible:ring-2"
      >
        <span className="text-meta w-11 shrink-0 pt-0.5 font-mono text-xs">{meal.time ?? ""}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[13px]">
            {meal.items
              .map((item) =>
                item.grams === null ? item.name : `${item.name} ${gramsText(item.grams, t)}`,
              )
              .join(", ")}
          </span>
          <span className="text-muted-foreground font-mono text-[11px]">
            {macroText(meal.totals, t)}
            {meal.items.some((item) => item.estimated) ? `, ${t("item.estimate")}` : ""}
          </span>
        </span>
        <span className="shrink-0 font-mono text-[13px] font-medium whitespace-nowrap tabular-nums">
          {kcalText(meal.totals.kcal, t)}
        </span>
      </button>
    </li>
  );
}
