import { useLocale, useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import type { PartView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import type { Series } from "../common/series.ts";
import { columnSaid } from "./column-said.ts";

export interface ColumnData {
  key: string;
  /** the full name of the column, such as a date */
  title: string;
  /** what stands under it, empty on columns too close to their neighbours to be named */
  tick: string;
  total: number;
  parts: readonly PartView[];
  selected?: boolean | undefined;
  /** another column is the selected one */
  dimmed?: boolean | undefined;
  latest?: boolean | undefined;
}

export function Column({
  column,
  ceiling,
  series,
  written,
  onPick,
}: {
  column: ColumnData;
  ceiling: number;
  series: (key: string) => Series;
  written: boolean;
  onPick?: ((key: string) => void) | undefined;
}) {
  const t = useT();
  const locale = useLocale();
  const total = column.total === 0 ? t("chart.nothing") : formatMinutes(column.total, locale);
  const spoken = columnSaid(column, series, locale, t);
  const height = `${(column.total / ceiling) * 100}%`;
  return (
    <li className="flex min-w-0 flex-1 flex-col items-center">
      <button
        type="button"
        data-mark={column.key}
        aria-label={spoken}
        aria-current={column.selected ? "date" : undefined}
        onClick={() => onPick?.(column.key)}
        className={cn(
          "rounded-small focus-visible:ring-ring flex h-44 w-full flex-col items-center justify-end outline-none focus-visible:ring-2",
          "hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)]",
          onPick ? "cursor-pointer" : "cursor-default",
        )}
      >
        <span
          data-anchor=""
          className={cn(
            "relative flex w-full max-w-6 flex-col-reverse gap-0.5 transition-[height,opacity] duration-300 motion-reduce:transition-none",
            column.dimmed && "opacity-45",
          )}
          style={{ height }}
        >
          {written && (
            <span className="text-foreground absolute -top-4 left-1/2 -translate-x-1/2 font-mono text-[10px] whitespace-nowrap">
              {total}
            </span>
          )}
          {column.parts.map((part) => (
            <span
              key={part.key}
              className={cn(
                "block min-h-px w-full basis-0 last:rounded-t-[4px]",
                series(part.key).fill,
              )}
              style={{ flexGrow: part.minutes }}
            />
          ))}
        </span>
      </button>
      <span
        aria-hidden="true"
        className={cn(
          "mt-1.5 h-4 font-mono text-[10px] whitespace-nowrap",
          column.selected ? "text-foreground font-semibold" : "text-meta",
        )}
      >
        {column.tick}
      </span>
    </li>
  );
}
