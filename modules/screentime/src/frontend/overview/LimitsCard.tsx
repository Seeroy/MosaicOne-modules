import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Gauge } from "@phosphor-icons/react";
import type { Overview } from "../../shared/contract.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { useSeries } from "../common/series.ts";
import { LimitMeter } from "./LimitMeter.tsx";

/** Limits only warn: how far each has come in the day or week shown */
export function LimitsCard({ found }: { found: Overview }) {
  const t = useT();
  const navigate = useNavigate();
  const series = useSeries(found.categories);
  return (
    <SectionCard
      icon={Gauge}
      title={t("limits.title")}
      actions={
        <Button variant="ghost" size="sm" onClick={() => navigate("/m/screentime/rules")}>
          {t("limits.manage")}
        </Button>
      }
    >
      {found.limits.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">{t("limits.none")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {found.limits.map((state) => (
            <LimitMeter
              key={state.id}
              state={state}
              name={state.categoryId === null ? t("limits.all") : series(state.categoryId).name}
            />
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
