import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { PencilSimple } from "@phosphor-icons/react";
import type { NightView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { dayLong } from "../common/dates.ts";
import { ScoreRing } from "../common/ScoreRing.tsx";
import { PhaseBar } from "./PhaseBar.tsx";
import { ScoreParts } from "./ScoreParts.tsx";

/** The latest night, which the screen leads with */
export function LastNightCard({
  night,
  today,
  onOpen,
}: {
  night: NightView;
  today: string;
  onOpen: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <Card className="gap-4 p-5">
      <header className="flex items-center gap-2">
        <h2 className="text-muted-foreground text-xs">
          {night.date === today ? t("last.tonight") : t("last.title")}
          <span className="text-meta ml-2 font-mono">{dayLong(night.date, locale)}</span>
        </h2>
        <Button
          variant="ghost"
          size="icon-sm"
          className="-my-1 ml-auto"
          aria-label={t("night.edit")}
          onClick={onOpen}
        >
          <PencilSimple aria-hidden="true" />
        </Button>
      </header>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <ScoreRing score={night.quality.score} level={night.quality.level} />
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="font-mono text-4xl leading-none font-medium tracking-tight whitespace-nowrap sm:text-[42px]">
            {formatMinutes(night.asleep, locale)}
          </p>
          {night.bedTime && night.wakeTime && (
            <p className="font-mono text-sm">
              {night.bedTime} - {night.wakeTime}
            </p>
          )}
          <p className="text-muted-foreground flex flex-wrap gap-x-3 text-xs">
            {night.feeling !== null && <span>{t(`feeling.${night.feeling}`)}</span>}
            {night.heartRateAvg !== null && (
              <span>{t("last.heart", { n: night.heartRateAvg })}</span>
            )}
          </p>
        </div>
      </div>
      <PhaseBar night={night} />
      <ScoreParts quality={night.quality} />
    </Card>
  );
}
