import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ChartReadout } from "@mosaic/ui/components/chart-readout";
import { formatMinutes } from "../../shared/duration.ts";
import type { Series } from "../common/series.ts";
import { Column, type ColumnData } from "./Column.tsx";
import { columnSaid } from "./column-said.ts";
import { ColumnDetails } from "./ColumnDetails.tsx";
import { ceilingOf } from "./scale.ts";

/** Columns of time split into categories, on one axis from zero */
export function StackedColumns({
  columns,
  series,
  label,
  onPick,
}: {
  columns: readonly ColumnData[];
  series: (key: string) => Series;
  /** what the chart shows, for assistive technology */
  label: string;
  onPick?: ((key: string) => void) | undefined;
}) {
  const t = useT();
  const locale = useLocale();
  const largest = Math.max(0, ...columns.map((column) => column.total));
  const ceiling = ceilingOf(largest);
  const peak = columns.findIndex((column) => column.total === largest);
  return (
    <figure aria-label={label} className="flex gap-2">
      <div
        aria-hidden="true"
        className="text-meta flex h-44 flex-col justify-between font-mono text-[10px] leading-none"
      >
        {[ceiling, ceiling / 2, 0].map((mark) => (
          <span key={mark} className="whitespace-nowrap">
            {mark === 0 ? t("chart.zero") : formatMinutes(mark, locale)}
          </span>
        ))}
      </div>
      <div className="relative min-w-0 flex-1">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 flex h-44 flex-col justify-between"
        >
          <span className="border-border border-t" />
          <span className="border-border border-t" />
          <span className="border-border-strong border-t" />
        </div>
        <ChartReadout
          label={label}
          keys="marks"
          listed={false}
          marks={columns.map((column) => ({
            key: column.key,
            said: columnSaid(column, series, locale, t),
            details: <ColumnDetails column={column} series={series} />,
          }))}
        >
          <ol className="relative flex items-start justify-between gap-0.5 sm:gap-1">
            {columns.map((column, index) => (
              <Column
                key={column.key}
                column={column}
                ceiling={ceiling}
                series={series}
                // only the tallest and the latest are written out, the rest are in the bubble and table
                written={
                  columns.length <= 8 &&
                  column.total > 0 &&
                  (index === peak || column.latest === true)
                }
                onPick={onPick}
              />
            ))}
          </ol>
        </ChartReadout>
      </div>
    </figure>
  );
}
