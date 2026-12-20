import type { Translate } from "@mosaic/sdk";
import type { ColumnData } from "../chart/ChartColumn.tsx";
import type { Report, ReportDay } from "../../shared/contract.ts";
import { dayShort, weekdayShort } from "../../shared/format.ts";

// as many dates as fit under a chart on a phone
const TICKS = 5;

/** one column a day, named the same way under every chart */
export function dayColumns(
  report: Report,
  locale: string,
  t: Translate,
  of: (day: ReportDay) => { value: number; said: string; logged: boolean },
): ColumnData[] {
  const weekly = report.days.length <= 7;
  const every = weekly ? 1 : Math.ceil(report.days.length / TICKS);
  return report.days.map((day, index) => {
    const { value, said, logged } = of(day);
    const date = dayShort(day.date, locale);
    return {
      key: day.date,
      // counted from the end, so today is always named
      tick:
        (report.days.length - 1 - index) % every === 0
          ? weekly
            ? weekdayShort(day.date, locale)
            : date
          : "",
      said: `${date}: ${logged ? said : t("chart.nothing")}`,
      segments: [{ key: "value", value, fill: "bg-chart" }],
      latest: day.date === report.today,
    };
  });
}
