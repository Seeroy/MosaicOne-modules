import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ChartReadout } from "@mosaic/ui/components/chart-readout";
import { cn } from "@mosaic/ui/lib/utils";
import { formatMinutes } from "../../shared/duration.ts";
import { MINUTES_IN_DAY } from "../../shared/limits.ts";
import type { Series } from "../common/series.ts";

const HOURS = [0, 6, 12, 18, 24];

/** how much of the twenty four hours of a day went into screens, split by category */
export function DayRibbon({ parts }: { parts: ReadonlyArray<Series & { minutes: number }> }) {
  const t = useT();
  const locale = useLocale();
  const used = parts.reduce((total, part) => total + part.minutes, 0);
  const spoken = t("ribbon.label", { time: formatMinutes(used, locale) });
  const shown = parts
    .filter((part) => part.minutes > 0)
    .map((part) => ({ ...part, said: `${part.name}: ${formatMinutes(part.minutes, locale)}` }));
  return (
    <div className="flex flex-col gap-1">
      <ChartReadout label={spoken} marks={shown} keys="marks" listed={false}>
        <div
          role="group"
          aria-label={spoken}
          className="bg-track rounded-small flex h-7 gap-0.5 overflow-hidden"
        >
          {shown.map((part) => (
            <button
              key={part.key}
              type="button"
              data-mark={part.key}
              aria-label={part.said}
              className={cn(
                "focus-visible:ring-ring h-full min-w-px cursor-default outline-none focus-visible:ring-2 focus-visible:ring-inset",
                part.fill,
              )}
              style={{ width: `${(part.minutes / Math.max(MINUTES_IN_DAY, used)) * 100}%` }}
            />
          ))}
        </div>
      </ChartReadout>
      <div aria-hidden="true" className="text-meta flex justify-between font-mono text-[10px]">
        {HOURS.map((hour) => (
          <span key={hour}>{t("ribbon.hour", { n: hour })}</span>
        ))}
      </div>
    </div>
  );
}
