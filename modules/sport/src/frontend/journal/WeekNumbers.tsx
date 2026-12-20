import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Metric } from "@mosaic/ui/components/metric";
import { Card } from "@mosaic/ui/components/ui/card";
import { Barbell, Fire, Path, Timer } from "@phosphor-icons/react";
import type { JournalWeek } from "../../shared/contract.ts";
import { formatMinutes, formatNumber } from "../../shared/format.ts";

/** the palette name of the tile of the package */
const TILE = "reminders";

/** The week in four figures, each beside the usual week before it */
export function WeekNumbers({ week }: { week: JournalWeek }) {
  const t = useT();
  const locale = useLocale();
  const { totals, usual } = week;
  const tonnes = (kilograms: number): string => formatNumber(kilograms / 1000, locale);
  const kilometres = (meters: number): string => formatNumber(meters / 1000, locale);
  const note = (value: string | undefined): string =>
    value === undefined ? t("numbers.little") : t("numbers.usual", { value });
  return (
    <Card className="p-4">
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Metric
          color={TILE}
          icon={Fire}
          label={t("numbers.workouts")}
          value={String(totals.workouts)}
          note={note(usual ? formatNumber(usual.workouts, locale) : undefined)}
        />
        <Metric
          color={TILE}
          icon={Timer}
          label={t("numbers.minutes")}
          value={String(totals.minutes)}
          note={note(usual ? formatMinutes(usual.minutes, locale) : undefined)}
        />
        <Metric
          color={TILE}
          icon={Barbell}
          label={t("numbers.tonnage")}
          value={tonnes(totals.tonnage)}
          note={note(usual ? tonnes(usual.tonnage) : undefined)}
        />
        <Metric
          color={TILE}
          icon={Path}
          label={t("numbers.distance")}
          value={kilometres(totals.distance)}
          note={note(usual ? kilometres(usual.distance) : undefined)}
        />
      </dl>
    </Card>
  );
}
