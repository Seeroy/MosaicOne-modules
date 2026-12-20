import { useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import type { Level } from "../../shared/kinds.ts";
import { LEVEL_SOFT } from "./level-look.ts";

/** The score as a pill; the word of the level is read out, the colour only repeats it */
export function ScoreBadge({ score, level }: { score: number; level: Level }) {
  const t = useT();
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap",
        LEVEL_SOFT[level],
      )}
    >
      {score}
      <span className="sr-only">
        {" "}
        {t("score.of")}, {t(`score.level.${level}`)}
      </span>
    </span>
  );
}
