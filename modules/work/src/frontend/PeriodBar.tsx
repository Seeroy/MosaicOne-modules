import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Button } from "@mosaic/ui/components/ui/button";
import { Calendar, CalendarBlank, CaretLeft, CaretRight, Sun } from "@phosphor-icons/react";
import { periodLabel, shiftDate } from "./period.ts";
import type { Period, Report } from "./work-api.ts";

const PERIODS = [
  { value: "day", icon: Sun },
  { value: "week", icon: CalendarBlank },
  { value: "month", icon: Calendar },
] as const;

export function PeriodBar({
  period,
  date,
  today,
  report,
  onPeriod,
  onDate,
}: {
  period: Period;
  date: string;
  today: string;
  report: Report;
  onPeriod: (period: Period) => void;
  /** undefined goes back to today */
  onDate: (date: string | undefined) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const here = report.first <= today && today <= report.last;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Segmented<Period>
        label={t("period.label")}
        value={period}
        onChange={onPeriod}
        options={PERIODS.map(({ value, icon }) => ({ value, icon, label: t(`period.${value}`) }))}
      />
      <div className="ml-auto flex items-center gap-1">
        {!here && (
          <Button variant="ghost" onClick={() => onDate(undefined)}>
            {t("period.current")}
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("period.previous")}
          onClick={() => onDate(shiftDate(period, date, -1))}
        >
          <CaretLeft weight="bold" />
        </Button>
        <span aria-live="polite" className="min-w-36 text-center text-[13px] font-medium">
          {periodLabel(period, report, locale)}
        </span>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("period.next")}
          disabled={report.last >= today}
          onClick={() => onDate(shiftDate(period, date, 1))}
        >
          <CaretRight weight="bold" />
        </Button>
      </div>
    </div>
  );
}
