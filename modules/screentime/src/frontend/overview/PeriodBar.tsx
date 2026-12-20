import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Button } from "@mosaic/ui/components/ui/button";
import {
  Calendar,
  CalendarBlank,
  CalendarDots,
  CaretLeft,
  CaretRight,
} from "@phosphor-icons/react";
import { stepPeriod } from "../../shared/days.ts";
import { type Period, PERIODS } from "../../shared/kinds.ts";
import { canGoOn, periodTitle } from "./view.ts";

const ICONS = { day: CalendarBlank, week: CalendarDots, month: Calendar } as const;

export function PeriodBar({
  period,
  date,
  today,
  onPeriod,
  onDate,
}: {
  period: Period;
  date: string;
  today: string;
  onPeriod: (period: Period) => void;
  onDate: (date: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Segmented
        label={t("period.label")}
        value={period}
        onChange={onPeriod}
        options={PERIODS.map((value) => ({
          value,
          label: t(`period.${value}`),
          icon: ICONS[value],
        }))}
      />
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("period.back")}
          onClick={() => onDate(stepPeriod(period, date, -1))}
        >
          <CaretLeft weight="bold" aria-hidden="true" />
        </Button>
        <p aria-live="polite" className="min-w-32 text-center font-mono text-sm">
          {periodTitle(period, date, locale)}
        </p>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("period.next")}
          disabled={!canGoOn(period, date, today)}
          onClick={() => {
            const next = stepPeriod(period, date, 1);
            onDate(next > today ? today : next);
          }}
        >
          <CaretRight weight="bold" aria-hidden="true" />
        </Button>
      </div>
      <Button
        variant="outline"
        disabled={date === today}
        onClick={() => onDate(today)}
        className="ml-auto"
      >
        {t("period.today")}
      </Button>
    </div>
  );
}
