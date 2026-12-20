import { useLocale, useT } from "@mosaic/sdk/frontend";
import type { Trends } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { ChangeNote } from "../common/ChangeNote.tsx";
import { dayShort } from "../common/dates.ts";
import { Dot } from "../common/Dot.tsx";
import type { Series } from "../common/series.ts";
import { Sparks } from "./Sparks.tsx";

export function TrendRow({
  row,
  series,
  weeks,
}: {
  row: Trends["rows"][number];
  series: Series;
  weeks: Trends["weeks"];
}) {
  const t = useT();
  const locale = useLocale();
  const spoken = weeks
    .map(
      (week, index) =>
        `${dayShort(week.from, locale)} ${formatMinutes(row.points[index] ?? 0, locale)}`,
    )
    .join(", ");
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <div className="flex min-w-36 flex-1 items-center gap-2 text-[13px]">
        <Dot fill={series.fill} />
        <span className="truncate font-medium">{series.name}</span>
      </div>
      <Sparks
        name={series.name}
        fill={series.fill}
        label={`${series.name}: ${spoken}`}
        points={weeks.map((week, index) => {
          const value = row.points[index] ?? 0;
          return {
            key: week.from,
            value,
            said: `${dayShort(week.from, locale)}: ${formatMinutes(value, locale)}`,
          };
        })}
      />
      <div className="ml-auto flex min-w-32 flex-col items-end gap-0.5">
        <span className="font-mono text-sm whitespace-nowrap">
          {t("trends.perDay", { time: formatMinutes(row.latest, locale) })}
        </span>
        {row.change === null ? (
          <span className="text-meta text-xs">{t("total.tooFew")}</span>
        ) : (
          <ChangeNote change={row.change} />
        )}
      </div>
    </li>
  );
}
