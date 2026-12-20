import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";
import { Card } from "@mosaic/ui/components/ui/card";
import { Info, MoonStars, WarningCircle } from "@phosphor-icons/react";
import { useTonight } from "../api/use-sleep.ts";
import { formatMinutes } from "../../shared/duration.ts";

/** When to go to bed tonight and why, counted by the module without a model */
export function TonightCard() {
  const t = useT();
  const locale = useLocale();
  const tonight = useTonight();
  const advice = tonight.data;
  if (tonight.isError && !advice) {
    return (
      <ErrorNotice
        title={t("tonight.failed")}
        explanation={t("tonight.failedText")}
        action={t("loadError.retry")}
        onAction={() => void tonight.refetch()}
      />
    );
  }
  if (!advice) {
    return (
      <div
        role="status"
        aria-label={t("loading")}
        className="bg-track rounded-card min-h-48 animate-pulse motion-reduce:animate-none"
      />
    );
  }
  return (
    <Card className="gap-3 p-5">
      <header className="flex items-center gap-2">
        <MoonStars weight="duotone" className="text-accent-text size-5" aria-hidden="true" />
        <h2 className="text-[15px] font-semibold">{t("tonight.title")}</h2>
      </header>
      <div className="flex flex-col gap-1">
        <p className="font-mono text-4xl leading-none font-medium tracking-tight sm:text-[42px]">
          {advice.bedTime}
        </p>
        <p className="text-muted-foreground text-[13px]">
          {t("tonight.until", {
            wake: advice.wakeTime,
            time: formatMinutes(advice.sleepMinutes, locale),
          })}
        </p>
        <p className="text-meta text-xs">{t(`tonight.from.${advice.wakeFrom}`)}</p>
      </div>
      {advice.reasons.length > 0 && (
        <ul className="flex flex-col gap-1.5 text-[13px]">
          {advice.reasons.map((reason) => (
            <li key={reason} className="flex gap-2">
              <Info
                weight="duotone"
                className="text-accent-text mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              {reason}
            </li>
          ))}
        </ul>
      )}
      {advice.shortStreak && (
        <p className="flex gap-2 text-[13px]">
          <WarningCircle
            weight="duotone"
            className="text-warn mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          {t("tonight.shortStreak")}
        </p>
      )}
      {advice.unavailable.length > 0 && (
        <p className="text-muted-foreground text-xs">
          {t("tonight.without", {
            sources: advice.unavailable.map((key) => t(`outside.${key}`)).join(", "),
          })}
        </p>
      )}
    </Card>
  );
}
