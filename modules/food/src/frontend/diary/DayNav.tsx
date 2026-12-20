import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { shiftDay } from "../../shared/days.ts";
import { dayLong } from "../../shared/format.ts";

export function DayNav({
  date,
  today,
  onChange,
}: {
  date: string;
  today: string;
  /** null for today, so the screen follows midnight */
  onChange: (date: string | null) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const go = (days: number): void => {
    const next = shiftDay(date, days);
    onChange(next >= today ? null : next);
  };
  return (
    <nav aria-label={t("day.nav")} className="flex items-center gap-1">
      <Button variant="ghost" size="icon" aria-label={t("day.previous")} onClick={() => go(-1)}>
        <CaretLeft weight="bold" aria-hidden="true" />
      </Button>
      <p
        className="min-w-44 text-center text-sm font-medium first-letter:uppercase"
        aria-live="polite"
      >
        {date === today ? `${t("day.today")}, ` : ""}
        {dayLong(date, locale)}
      </p>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("day.next")}
        disabled={date >= today}
        onClick={() => go(1)}
      >
        <CaretRight weight="bold" aria-hidden="true" />
      </Button>
      {date !== today && (
        <Button variant="outline" size="sm" onClick={() => onChange(null)}>
          {t("day.backToToday")}
        </Button>
      )}
    </nav>
  );
}
