import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ChartReadout } from "@mosaic/ui/components/chart-readout";
import { fromNoon } from "../../shared/clock.ts";
import type { NightView } from "../../shared/contract.ts";
import { axisOf, percent } from "./axis.ts";
import { nightSaid } from "./night-said.ts";
import { StripColumn } from "./StripColumn.tsx";

/** A week of nights on a clock that runs downwards from the evening to the morning */
export function NightStrip({
  days,
  nights,
  onOpen,
}: {
  days: readonly string[];
  nights: readonly NightView[];
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const axis = axisOf(nights);
  const mornings = days.map((date) => {
    const night = nights.find((item) => item.date === date);
    return { key: date, night, said: nightSaid(date, night, locale, t) };
  });
  return (
    <figure aria-label={t("strip.title")} className="flex gap-2 pt-1">
      <div aria-hidden="true" className="text-meta relative h-48 w-9 font-mono text-[10px]">
        {axis.marks.map((mark) => (
          <span
            key={mark}
            className="absolute right-0 -translate-y-1/2"
            style={{ top: `${percent(axis, mark)}%` }}
          >
            {fromNoon(mark)}
          </span>
        ))}
      </div>
      <div className="relative min-w-0 flex-1">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-48">
          {axis.marks.map((mark) => (
            <span
              key={mark}
              className="border-border absolute inset-x-0 border-t"
              style={{ top: `${percent(axis, mark)}%` }}
            />
          ))}
        </div>
        <ChartReadout label={t("strip.title")} marks={mornings} keys="marks" listed={false}>
          <ol className="relative flex gap-0.5 sm:gap-1">
            {mornings.map(({ key, night, said }, index) => (
              <StripColumn
                key={key}
                date={key}
                said={said}
                night={night}
                axis={axis}
                latest={index === days.length - 1}
                onOpen={onOpen}
              />
            ))}
          </ol>
        </ChartReadout>
      </div>
    </figure>
  );
}
