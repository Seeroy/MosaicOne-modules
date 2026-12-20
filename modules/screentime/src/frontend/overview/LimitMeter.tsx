import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Progress } from "@mosaic/ui/components/ui/progress";
import { cn } from "@mosaic/ui/lib/utils";
import { Warning } from "@phosphor-icons/react";
import type { LimitStateView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";

const NEAR = 0.8;

export function LimitMeter({ state, name }: { state: LimitStateView; name: string }) {
  const t = useT();
  const locale = useLocale();
  const near = !state.over && state.used >= state.minutes * NEAR;
  const figures = t("limits.of", {
    used: formatMinutes(state.used, locale),
    limit: formatMinutes(state.minutes, locale),
  });
  return (
    <li className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        {(state.over || near) && (
          <Warning
            weight="duotone"
            className={cn("size-4", state.over ? "text-danger" : "text-warn")}
            aria-hidden="true"
          />
        )}
        <span className="font-medium">{name}</span>
        <span className="text-meta text-xs">{t(`limits.per.${state.period}`)}</span>
        {state.over && <span className="text-danger text-xs font-medium">{t("limits.over")}</span>}
        <span className="ml-auto font-mono text-xs whitespace-nowrap">{figures}</span>
      </div>
      <Progress
        meter
        value={state.used}
        max={state.minutes}
        label={`${name}: ${figures}`}
        indicatorClassName={state.over ? "bg-danger" : near ? "bg-warn" : "bg-chart"}
      />
    </li>
  );
}
