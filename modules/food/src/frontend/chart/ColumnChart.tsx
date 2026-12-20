import { useT } from "@mosaic/sdk/frontend";
import { ChartReadout } from "@mosaic/ui/components/chart-readout";
import { ChartColumn, type ColumnData } from "./ChartColumn.tsx";

/** Columns on one axis from zero, with an optional line to aim for */
export function ColumnChart({
  columns,
  ceiling,
  format,
  label,
  target,
}: {
  columns: readonly ColumnData[];
  ceiling: number;
  /** how a mark of the axis is written */
  format: (value: number) => string;
  /** what the chart shows, for assistive technology */
  label: string;
  target?: number | undefined;
}) {
  const t = useT();
  return (
    <figure aria-label={label} className="flex gap-2 pt-1">
      <div
        aria-hidden="true"
        className="text-meta flex h-40 w-12 flex-col items-end justify-between font-mono text-[10px] leading-none whitespace-nowrap"
      >
        {[ceiling, ceiling / 2, 0].map((mark) => (
          <span key={mark}>{mark === 0 ? t("chart.zero") : format(mark)}</span>
        ))}
      </div>
      <div className="relative min-w-0 flex-1">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 flex h-40 flex-col justify-between"
        >
          <span className="border-border border-t" />
          <span className="border-border border-t" />
          <span className="border-border-strong border-t" />
        </div>
        <ChartReadout label={label} marks={columns} keys="marks">
          <ol className="relative flex items-start justify-between gap-px sm:gap-0.5">
            {columns.map((column) => (
              <ChartColumn key={column.key} column={column} ceiling={ceiling} />
            ))}
          </ol>
        </ChartReadout>
        {target !== undefined && target <= ceiling && (
          <div
            aria-hidden="true"
            className="border-foreground pointer-events-none absolute inset-x-0 border-t border-dashed opacity-60"
            style={{ top: `calc(${(1 - target / ceiling) * 10}rem)` }}
          />
        )}
      </div>
    </figure>
  );
}
