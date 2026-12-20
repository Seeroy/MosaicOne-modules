import { useLocale, useT } from "@mosaic/sdk/frontend";
import { formatMinutes } from "../../shared/duration.ts";
import type { Series } from "../common/series.ts";
import type { ColumnData } from "./Column.tsx";

/** The figures of the chart as a table, for reading them without colour or pointer */
export function DataTable({
  columns,
  series,
  parts,
}: {
  columns: readonly ColumnData[];
  series: (key: string) => Series;
  /** the keys of the parts, in the order of the legend */
  parts: readonly string[];
}) {
  const t = useT();
  const locale = useLocale();
  const time = (minutes: number) => (minutes === 0 ? "-" : formatMinutes(minutes, locale));
  return (
    <div className="max-h-72 overflow-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-muted-foreground text-left">
            <th scope="col" className="py-1 pr-3 font-medium">
              {t("chart.period")}
            </th>
            <th scope="col" className="py-1 pr-3 text-right font-medium">
              {t("chart.total")}
            </th>
            {parts.map((key) => (
              <th
                key={key}
                scope="col"
                className="py-1 pr-3 text-right font-medium whitespace-nowrap"
              >
                {series(key).name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {columns.map((column) => (
            <tr key={column.key} className="border-border border-t">
              <th scope="row" className="py-1.5 pr-3 text-left font-normal whitespace-nowrap">
                {column.title}
              </th>
              <td className="py-1.5 pr-3 text-right whitespace-nowrap">{time(column.total)}</td>
              {parts.map((key) => (
                <td key={key} className="py-1.5 pr-3 text-right whitespace-nowrap">
                  {time(column.parts.find((part) => part.key === key)?.minutes ?? 0)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
