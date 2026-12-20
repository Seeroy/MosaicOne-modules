import { useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import type { Level } from "../../shared/kinds.ts";
import { LEVEL_TEXT } from "./level-look.ts";

const RADIUS = 52;
const LENGTH = 2 * Math.PI * RADIUS;
/** the ring opens at the bottom, like a dial */
const ARC = 0.75;

/** The score of a night as a dial from 0 to 100 */
export function ScoreRing({ score, level }: { score: number; level: Level }) {
  const t = useT();
  const word = t(`score.level.${level}`);
  return (
    <div
      role="img"
      aria-label={`${t("score.title")} ${score} ${t("score.of")}, ${word}`}
      className="relative size-36 shrink-0"
    >
      <svg viewBox="0 0 120 120" className="size-full rotate-[135deg]" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${LENGTH * ARC} ${LENGTH}`}
          className="stroke-track"
        />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${LENGTH * ARC * (score / 100)} ${LENGTH}`}
          className={cn(
            "transition-[stroke-dasharray] duration-300 motion-reduce:transition-none",
            LEVEL_TEXT[level],
            score === 0 && "opacity-0",
          )}
        />
      </svg>
      <div
        className="absolute inset-0 flex flex-col items-center justify-center"
        aria-hidden="true"
      >
        <span className="font-mono text-[40px] leading-none font-medium tabular-nums">{score}</span>
        <span className={cn("text-xs font-medium", LEVEL_TEXT[level])}>{word}</span>
      </div>
    </div>
  );
}
