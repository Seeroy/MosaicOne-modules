import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Card } from "@mosaic/ui/components/ui/card";
import { Progress } from "@mosaic/ui/components/ui/progress";
import { formatDuration } from "../duration.ts";
import type { Current } from "./work-api.ts";

/** Today in large figures and the week against its norm */
export function NormCard({ current }: { current: Current }) {
  const t = useT();
  const locale = useLocale();
  const { todayMinutes, weekMinutes, normMinutes } = current;
  const duration = (minutes: number): string => formatDuration(minutes, locale);
  const left = normMinutes === null ? 0 : normMinutes - weekMinutes;
  return (
    <Card className="h-full justify-between gap-4 p-[18px]">
      <div className="flex flex-col gap-1">
        <h2 className="text-muted-foreground text-[13px]">{t("norm.today")}</h2>
        <p className="font-mono text-[34px] leading-tight font-medium tracking-tight tabular-nums">
          {duration(todayMinutes)}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px]">
          <span className="text-muted-foreground">{t("norm.week")}</span>
          <span className="font-mono tabular-nums">
            {duration(weekMinutes)}
            {normMinutes !== null && <span className="text-meta"> / {duration(normMinutes)}</span>}
          </span>
        </div>
        {normMinutes !== null && (
          <>
            <Progress meter value={weekMinutes} max={normMinutes} label={t("norm.progress")} />
            <p className="text-muted-foreground text-xs">
              {left > 0
                ? t("norm.left", { time: duration(left) })
                : left === 0
                  ? t("norm.done")
                  : t("norm.over", { time: duration(-left) })}
            </p>
          </>
        )}
      </div>
    </Card>
  );
}
