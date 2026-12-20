import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Progress } from "@mosaic/ui/components/ui/progress";
import type { PartView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";

/** One part of the score: its points and the figures it was counted from */
export function ScorePartRow({ part }: { part: PartView }) {
  const t = useT();
  const locale = useLocale();
  const time = (minutes: number) => formatMinutes(minutes, locale);
  const why = (): string => {
    switch (part.key) {
      case "duration":
        return t("score.why.duration", { asleep: time(part.asleep), target: time(part.target) });
      case "regularity":
        return t("score.why.regularity", {
          bed: time(part.bedOff),
          wake: time(part.wakeOff),
          n: part.nights,
        });
      case "deep":
        return t("score.why.deep", { share: Math.round(part.share * 100) });
      case "continuity":
        return [
          part.awake === null ? null : t("score.why.awake", { time: time(part.awake) }),
          part.awakenings === null ? null : t("score.why.awakenings", { n: part.awakenings }),
        ]
          .filter(Boolean)
          .join(", ");
      default:
        return part satisfies never;
    }
  };
  const name = t(`score.part.${part.key}`);
  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3 text-[13px]">
        <span className="font-medium">{name}</span>
        <span className="font-mono tabular-nums">{part.points}</span>
      </div>
      <Progress value={part.points} meter label={name} indicatorClassName="bg-chart" />
      <p className="text-muted-foreground text-xs">{why()}</p>
    </li>
  );
}
