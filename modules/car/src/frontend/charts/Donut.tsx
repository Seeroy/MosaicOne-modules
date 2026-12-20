import { ChartReadout, type ChartMark } from "@mosaic/ui/components/chart-readout";
import type { Part } from "./use-spend-parts.ts";

const RADIUS = 42;
const LENGTH = 2 * Math.PI * RADIUS;
const GAP = 1.5;

/** the shares of a whole as a ring, a slice under the pointer says its figure */
export function Donut({
  parts,
  center,
  label,
  said,
}: {
  parts: readonly Part[];
  center: string;
  label: string;
  said: (part: Part) => string;
}) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const arcs = parts.map((part, index) => {
    const from = parts.slice(0, index).reduce((sum, one) => sum + one.value, 0) / total;
    const share = part.value / total;
    const middle = (from + share / 2) * 2 * Math.PI;
    return {
      part,
      from,
      share,
      x: 50 + RADIUS * Math.cos(middle),
      y: 50 + RADIUS * Math.sin(middle),
    };
  });
  const marks: ChartMark[] = parts.map((part) => ({ key: part.key, said: said(part) }));
  return (
    <ChartReadout label={label} marks={marks} pick="mark" className="size-36 shrink-0">
      {(active) => (
        <div aria-hidden="true" className="relative size-full">
          <svg viewBox="0 0 100 100" className="size-full -rotate-90">
            {arcs.map(({ part, from, share, x, y }) => (
              <g key={part.key} data-mark={part.key}>
                <circle
                  cx="50"
                  cy="50"
                  r={RADIUS}
                  fill="none"
                  strokeWidth={active === part.key ? 16 : 13}
                  className={part.stroke}
                  strokeDasharray={`${Math.max(share * LENGTH - (parts.length > 1 ? GAP : 0), 0.5)} ${LENGTH}`}
                  strokeDashoffset={-from * LENGTH}
                />
                {/* the middle of the arc, where the bubble stands */}
                <circle data-anchor="" cx={x} cy={y} r="1" fill="none" />
              </g>
            ))}
          </svg>
          <span className="pointer-events-none absolute inset-0 grid place-items-center font-mono text-xs font-medium tabular-nums">
            {center}
          </span>
        </div>
      )}
    </ChartReadout>
  );
}
