import { RelatedRecords, useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { CalendarSlash } from "@phosphor-icons/react";
import type { Overview } from "../../shared/contract.ts";
import type { Device } from "../../shared/kinds.ts";
import { ChartCard } from "../chart/ChartCard.tsx";
import { dayShort } from "../common/dates.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { AppsCard } from "./AppsCard.tsx";
import { CategoryCard } from "./CategoryCard.tsx";
import { DayDevices } from "./DayDevices.tsx";
import { LimitsCard } from "./LimitsCard.tsx";
import { TotalCard } from "./TotalCard.tsx";
import { chartColumns } from "./view.ts";

/** Everything about the period on screen */
export function PeriodContent({
  found,
  onDay,
  onJump,
  onOpen,
}: {
  found: Overview;
  onDay: (date: string) => void;
  /** moves the period to a day without changing its length */
  onJump: (date: string) => void;
  onOpen: (device: Device) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const chart = (
    <ChartCard
      title={found.period === "day" ? t("chart.around") : t("chart.byDay")}
      columns={chartColumns(found, locale)}
      categories={found.categories}
      onPick={onDay}
    />
  );
  if (found.total === 0) {
    const { latest } = found;
    return (
      <>
        <EmptyNote
          icon={CalendarSlash}
          title={t(`empty.${found.period}`)}
          text={t("empty.text")}
          action={
            latest && (
              <Button variant="outline" onClick={() => onJump(latest)}>
                {t("empty.latest", { date: dayShort(latest, locale) })}
              </Button>
            )
          }
        />
        {found.columns.some((column) => column.total > 0) && chart}
      </>
    );
  }
  return (
    <>
      <TotalCard found={found} />
      {found.period === "day" && <DayDevices found={found} onOpen={onOpen} />}
      {chart}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <CategoryCard found={found} />
        <LimitsCard found={found} />
      </div>
      <AppsCard found={found} />
      {found.period === "day" && (
        <Card className="p-4 empty:hidden">
          <RelatedRecords entity="day" id={found.date} />
        </Card>
      )}
    </>
  );
}
