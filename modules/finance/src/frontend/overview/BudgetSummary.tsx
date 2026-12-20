import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Target } from "@phosphor-icons/react";
import type { BudgetView } from "../../shared/contract.ts";
import { BudgetMeter } from "../budgets/BudgetMeter.tsx";
import { SectionCard } from "../common/SectionCard.tsx";

const SHOWN = 4;

export function BudgetSummary({
  budgets,
  onOpen,
}: {
  budgets: readonly BudgetView[];
  onOpen: () => void;
}) {
  const t = useT();
  return (
    <SectionCard
      icon={Target}
      title={t("budgets.title")}
      actions={
        <Button variant="ghost" size="sm" onClick={onOpen}>
          {budgets.length === 0 ? t("budget.add") : t("all")}
        </Button>
      }
    >
      {budgets.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("budgets.emptyShort")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {budgets.slice(0, SHOWN).map((budget) => (
            <li key={budget.id}>
              <BudgetMeter budget={budget} />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
