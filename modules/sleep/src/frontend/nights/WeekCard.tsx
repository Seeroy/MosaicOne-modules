import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ChartBar } from "@phosphor-icons/react";
import { NightStrip } from "../chart/NightStrip.tsx";
import { dayShort } from "../common/dates.ts";
import { FiguresTable } from "../common/FiguresTable.tsx";
import { SectionCard } from "../common/SectionCard.tsx";
import type { Overview } from "../../shared/contract.ts";
import { daysOf, lastDays } from "../../shared/days.ts";
import { formatChange, formatMinutes } from "../../shared/duration.ts";

const DAYS = 7;

export function WeekCard({ found, onOpen }: { found: Overview; onOpen: (id: string) => void }) {
  const t = useT();
  const locale = useLocale();
  const { averages, before, week } = found;
  const days = daysOf(lastDays(found.today, DAYS));
  return (
    <SectionCard
      icon={ChartBar}
      title={t("week.title")}
      meta={averages && t("week.nights", { n: averages.nights })}
    >
      {averages ? (
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px]">
          <span>
            {t("week.average")}{" "}
            <span className="font-mono font-medium">{formatMinutes(averages.asleep, locale)}</span>
          </span>
          <span>
            {t("score.title")} <span className="font-mono font-medium">{averages.score}</span>
          </span>
          <span className="text-meta text-xs">
            {before
              ? t("week.against", { change: formatChange(averages.asleep - before.asleep, locale) })
              : t("week.noBefore")}
          </span>
        </p>
      ) : (
        <p className="text-muted-foreground text-[13px]">{t("week.empty")}</p>
      )}
      <NightStrip days={days} nights={week} onOpen={onOpen} />
      <FiguresTable
        head={[t("table.morning"), t("table.hours"), t("table.asleep"), t("score.title")]}
        rows={week.map((night) => [
          dayShort(night.date, locale),
          night.bedTime && night.wakeTime ? `${night.bedTime} - ${night.wakeTime}` : "-",
          formatMinutes(night.asleep, locale),
          String(night.quality.score),
        ])}
      />
    </SectionCard>
  );
}
