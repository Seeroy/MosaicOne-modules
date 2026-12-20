import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Card } from "@mosaic/ui/components/ui/card";
import type { Overview } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { ChangeNote } from "../common/ChangeNote.tsx";
import { useSeries } from "../common/series.ts";
import { DayRibbon } from "./DayRibbon.tsx";

/** The figure the screen leads with: the time of a day, or of an average day of the period */
export function TotalCard({ found }: { found: Overview }) {
  const t = useT();
  const locale = useLocale();
  const series = useSeries(found.categories);
  const single = found.period === "day";
  const headline = single ? found.total : found.average;
  const parts = found.shares.map((share) => ({
    ...series(share.key),
    minutes: Math.round(share.minutes / Math.max(found.days, 1)),
  }));
  return (
    <Card className="gap-4 p-5">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
        <div className="flex flex-col gap-1">
          <p className="text-muted-foreground text-xs">
            {single ? t("total.day") : t("total.average")}
          </p>
          <p className="font-mono text-4xl leading-none font-medium tracking-tight whitespace-nowrap sm:text-[42px]">
            {formatMinutes(headline, locale)}
          </p>
        </div>
        <div className="flex flex-col gap-1 pb-0.5">
          {found.change === null ? (
            <span className="text-meta text-xs">{t("total.tooFew")}</span>
          ) : (
            <span className="flex flex-wrap items-center gap-1.5">
              <ChangeNote change={found.change} />
              <span className="text-meta text-xs">
                {single ? t("total.againstWeek") : t(`total.against.${found.period}`)}
              </span>
            </span>
          )}
          {!single && (
            <span className="text-meta font-mono text-xs">
              {t("total.sum", { time: formatMinutes(found.total, locale), n: found.days })}
            </span>
          )}
        </div>
      </div>
      <DayRibbon parts={parts} />
      {found.devices.length > 1 && (
        <p className="text-muted-foreground flex flex-wrap gap-x-4 text-xs">
          {found.devices.map(({ device, minutes }) => (
            <span key={device}>
              {t(`devices.${device}`)}{" "}
              <span className="text-foreground font-mono">{formatMinutes(minutes, locale)}</span>
            </span>
          ))}
        </p>
      )}
    </Card>
  );
}
