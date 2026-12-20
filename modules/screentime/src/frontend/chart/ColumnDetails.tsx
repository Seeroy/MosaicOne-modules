import { useLocale, useT } from "@mosaic/sdk/frontend";
import { formatMinutes } from "../../shared/duration.ts";
import { Dot } from "../common/Dot.tsx";
import type { Series } from "../common/series.ts";
import type { ColumnData } from "./Column.tsx";

/** What the bubble of a column says: the total and every part of it */
export function ColumnDetails({
  column,
  series,
}: {
  column: ColumnData;
  series: (key: string) => Series;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <span className="flex min-w-36 flex-col gap-1">
      <span className="flex justify-between gap-3 font-medium">
        <span>{column.title}</span>
        <span className="font-mono">
          {column.total === 0 ? t("chart.nothing") : formatMinutes(column.total, locale)}
        </span>
      </span>
      {column.parts.toReversed().map((part) => (
        <span key={part.key} className="flex items-center gap-1.5">
          <Dot fill={series(part.key).fill} />
          <span className="text-muted-foreground mr-auto">{series(part.key).name}</span>
          <span className="font-mono">{formatMinutes(part.minutes, locale)}</span>
        </span>
      ))}
    </span>
  );
}
