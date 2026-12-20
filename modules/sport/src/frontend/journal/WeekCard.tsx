import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ChartReadout } from "@mosaic/ui/components/chart-readout";
import { Button } from "@mosaic/ui/components/ui/button";
import { CalendarDots, CaretLeft, CaretRight, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import type { JournalWeek, WorkoutView } from "../../shared/contract.ts";
import { shiftDay, weekStart } from "../../shared/days.ts";
import { dayText } from "../common/dates.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { DayColumn } from "./DayColumn.tsx";
import { WorkoutRow } from "./WorkoutRow.tsx";

/** a quiet week must not fill the bars of a moderate one */
const FULL_BAR = 400;

/** The week as seven bars of load; a pressed day lists what it holds */
export function WeekCard({
  week,
  today,
  onWeek,
  onOpen,
  onAdd,
}: {
  week: JournalWeek;
  today: string;
  /** undefined is the week of today */
  onWeek: (from: string | undefined) => void;
  onOpen: (workout: WorkoutView) => void;
  onAdd: (date: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const [picked, setPicked] = useState<string>();
  const current = week.from === weekStart(today);
  const day = week.days.find((item) => item.date === picked);
  const scale = Math.max(FULL_BAR, ...week.days.map((item) => item.load + item.plannedLoad));
  const columns = week.days.map((item) => ({
    key: item.date,
    day: item,
    said: t("week.day", {
      date: dayText(item.date, locale, { weekday: "long", day: "numeric", month: "long" }),
      load: item.load,
      planned: item.plannedLoad,
      count: item.workouts.filter((workout) => workout.status !== "skipped").length,
    }),
  }));
  const move = (days: number): void => {
    const from = shiftDay(week.from, days);
    setPicked(undefined);
    onWeek(from === weekStart(today) ? undefined : from);
  };
  return (
    <SectionCard
      icon={CalendarDots}
      title={current ? t("week.current") : t("week.title")}
      meta={`${dayText(week.from, locale)} - ${dayText(shiftDay(week.from, 6), locale)}`}
      actions={
        <>
          {!current && (
            <Button variant="ghost" size="sm" onClick={() => onWeek(undefined)}>
              {t("week.today")}
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("week.previous")}
            onClick={() => move(-7)}
          >
            <CaretLeft weight="bold" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("week.next")}
            onClick={() => move(7)}
          >
            <CaretRight weight="bold" />
          </Button>
        </>
      }
    >
      <ChartReadout label={t("week.title")} marks={columns} keys="marks" listed={false}>
        <div className="grid grid-cols-7 gap-1">
          {columns.map(({ key, day: item, said }) => (
            <DayColumn
              key={key}
              day={item}
              said={said}
              scale={scale}
              today={today}
              selected={item.date === day?.date}
              onSelect={() => setPicked(item.date === picked ? undefined : item.date)}
            />
          ))}
        </div>
      </ChartReadout>
      <p className="text-meta text-xs">{t("week.legend")}</p>
      {day && (
        <div className="border-border flex flex-col gap-1 border-t pt-2">
          {day.workouts.length === 0 && (
            <p className="text-muted-foreground px-1 text-[13px]">
              {t("week.rest", {
                date: dayText(day.date, locale, { day: "numeric", month: "long" }),
              })}
            </p>
          )}
          <ul className="flex flex-col">
            {day.workouts.map((workout) => (
              <WorkoutRow key={workout.id} workout={workout} today={today} onOpen={onOpen} />
            ))}
          </ul>
          <Button variant="ghost" size="sm" className="self-start" onClick={() => onAdd(day.date)}>
            <Plus weight="bold" aria-hidden="true" />
            {t("week.add")}
          </Button>
        </div>
      )}
    </SectionCard>
  );
}
