import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Progress } from "@mosaic/ui/components/ui/progress";
import { cn } from "@mosaic/ui/lib/utils";
import { WarningCircle, WarningOctagon } from "@phosphor-icons/react";
import type { BudgetView } from "../../shared/contract.ts";
import type { BudgetLevel } from "../../shared/kinds.ts";
import { CATEGORY_ICON } from "../common/category-icons.ts";
import { money } from "../common/format.ts";

const FILL: Readonly<Record<BudgetLevel, string>> = {
  ok: "bg-chart",
  warn: "bg-warn",
  over: "bg-danger",
};

/** A budget as a gauge; a level near the limit is said in words and a sign, not by colour alone */
export function BudgetMeter({ budget }: { budget: BudgetView }) {
  const t = useT();
  const locale = useLocale();
  const IconComponent = CATEGORY_ICON[budget.icon];
  const text = (minor: number): string => money(minor, budget.currency, locale);
  const left = budget.limit - budget.spent;
  const Sign = budget.level === "over" ? WarningOctagon : WarningCircle;
  return (
    <span className="flex w-full flex-col gap-1.5">
      <span className="flex items-center gap-2 text-sm">
        <IconComponent
          weight="duotone"
          className="text-accent-text size-4 shrink-0"
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1 truncate font-medium">{budget.name}</span>
        <span className="font-mono text-xs tabular-nums">{budget.percent}%</span>
      </span>
      <Progress
        meter
        value={budget.percent}
        max={100}
        label={`${budget.name}: ${budget.percent}%`}
        className="h-2"
        indicatorClassName={FILL[budget.level]}
      />
      <span className="text-muted-foreground flex flex-wrap justify-between gap-x-3 text-xs">
        <span className="font-mono tabular-nums">
          {t("budget.of", { spent: text(budget.spent), limit: text(budget.limit) })}
        </span>
        <span
          className={cn(
            "flex items-center gap-1",
            budget.level === "warn" && "text-warn",
            budget.level === "over" && "text-danger",
          )}
        >
          {budget.level !== "ok" && <Sign weight="fill" className="size-3.5" aria-hidden="true" />}
          {left < 0
            ? t("budget.over", { sum: text(-left) })
            : t("budget.left", { sum: text(left) })}
        </span>
      </span>
    </span>
  );
}
