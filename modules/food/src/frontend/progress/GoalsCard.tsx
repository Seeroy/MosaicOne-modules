import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { PencilSimple, Target } from "@phosphor-icons/react";
import type { Goals } from "../../shared/input.ts";
import { numberText } from "../../shared/format.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { GOAL_NAMES } from "./goals-form.ts";

export function GoalsCard({ goals, onEdit }: { goals: Goals; onEdit: () => void }) {
  const t = useT();
  const locale = useLocale();
  const set = GOAL_NAMES.flatMap((name) => {
    const value = goals[name];
    return value ? [{ name, value }] : [];
  });
  return (
    <SectionCard
      icon={Target}
      title={t("goals.title")}
      actions={
        <Button variant={set.length === 0 ? "primary" : "outline"} size="sm" onClick={onEdit}>
          <PencilSimple weight="duotone" aria-hidden="true" />
          {t(set.length === 0 ? "goals.set" : "goals.change")}
        </Button>
      }
    >
      {set.length === 0 ? (
        <p className="text-muted-foreground text-[13px]">{t("goals.none")}</p>
      ) : (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {set.map(({ name, value }) => (
            <div key={name} className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground text-xs">{t(`goals.${name}`)}</dt>
              <dd className="font-mono text-lg font-medium tabular-nums">
                {numberText(value, locale)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </SectionCard>
  );
}
