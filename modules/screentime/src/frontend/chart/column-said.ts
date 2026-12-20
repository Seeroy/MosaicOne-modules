import type { Translate } from "@mosaic/sdk";
import { formatMinutes } from "../../shared/duration.ts";
import type { Series } from "../common/series.ts";
import type { ColumnData } from "./Column.tsx";

/** all a screen reader hears of a column */
export function columnSaid(
  column: ColumnData,
  series: (key: string) => Series,
  locale: string,
  t: Translate,
): string {
  const total = column.total === 0 ? t("chart.nothing") : formatMinutes(column.total, locale);
  return [
    `${column.title}: ${total}`,
    ...column.parts.map(
      (part) => `${series(part.key).name} ${formatMinutes(part.minutes, locale)}`,
    ),
  ].join(", ");
}
