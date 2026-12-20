import type { Translate } from "@mosaic/sdk";
import type { ColumnData } from "../chart/ChartColumn.tsx";
import type { ColumnView, Trends } from "../../shared/contract.ts";
import { dayShort } from "../common/dates.ts";

// as many dates as fit under a chart on a phone
const TICKS = 4;

/** the columns of a chart with the same days named the same way under every chart */
export function chartColumns(
  data: Trends,
  locale: string,
  t: Translate,
  of: (column: ColumnView) => { segments: ColumnData["segments"]; said: string },
): ColumnData[] {
  const every = Math.ceil(data.columns.length / TICKS);
  return data.columns.map((column, index) => {
    const date = dayShort(column.from, locale);
    const name = data.weekly ? t("trends.weekFrom", { date }) : date;
    const { segments, said } = of(column);
    return {
      key: column.from,
      // counted from the end, so the latest column is always named
      tick: (data.columns.length - 1 - index) % every === 0 ? date : "",
      said: `${name}: ${column.nights === 0 ? t("chart.nothing") : said}`,
      segments,
      latest: index === data.columns.length - 1,
    };
  });
}
