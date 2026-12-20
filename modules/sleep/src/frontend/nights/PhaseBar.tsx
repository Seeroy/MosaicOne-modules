import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ChartReadout } from "@mosaic/ui/components/chart-readout";
import type { NightView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { Dot } from "../common/Dot.tsx";
import { type Phase, PHASE_FILL } from "../common/level-look.ts";

/** The night split into its phases, drawn only from the figures somebody told */
export function PhaseBar({ night }: { night: NightView }) {
  const t = useT();
  const locale = useLocale();
  const told: Array<[Phase, number | null]> = [
    ["deep", night.deepMinutes],
    ["rem", night.remMinutes],
    ["light", night.lightMinutes],
    ["awake", night.awakeMinutes],
  ];
  const phases = told.flatMap(([phase, minutes]) => (minutes ? [{ phase, minutes }] : []));
  if (phases.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <ChartReadout
        label={t("trends.phases")}
        marks={phases.map(({ phase, minutes }) => ({
          key: phase,
          said: `${t(`phase.${phase}`)}: ${formatMinutes(minutes, locale)}`,
        }))}
        listed={false}
        className="-my-2 py-2"
      >
        <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-full">
          {phases.map(({ phase, minutes }) => (
            <span
              key={phase}
              data-mark={phase}
              className={PHASE_FILL[phase]}
              style={{ flex: `${minutes} 0 0` }}
            />
          ))}
        </div>
      </ChartReadout>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {phases.map(({ phase, minutes }) => (
          <li key={phase} className="flex items-center gap-1.5">
            <Dot fill={PHASE_FILL[phase]} />
            <span className="text-muted-foreground">{t(`phase.${phase}`)}</span>
            <span className="font-mono">{formatMinutes(minutes, locale)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
