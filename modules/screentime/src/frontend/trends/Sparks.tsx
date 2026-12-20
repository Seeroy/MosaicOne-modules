import { ChartReadout, type ChartMark } from "@mosaic/ui/components/chart-readout";
import { cn } from "@mosaic/ui/lib/utils";

export interface SparkPoint extends ChartMark {
  value: number;
}

/** One category over the weeks as small columns, the latest in full strength */
export function Sparks({
  points,
  fill,
  name,
  label,
}: {
  points: readonly SparkPoint[];
  fill: string;
  name: string;
  /** every week in words */
  label: string;
}) {
  const largest = Math.max(1, ...points.map((point) => point.value));
  return (
    <ChartReadout label={name} marks={points} listed={false}>
      {(active) => (
        <div
          role="img"
          aria-label={label}
          className="border-border flex h-9 items-end gap-0.5 border-b"
        >
          {points.map((point, index) => (
            <span key={point.key} data-mark={point.key} className="flex h-full w-2.5 items-end">
              <span
                data-anchor=""
                className={cn(
                  "w-full rounded-t-[3px]",
                  fill,
                  index < points.length - 1 && active !== point.key && "opacity-55",
                )}
                style={{ height: `${(point.value / largest) * 100}%` }}
              />
            </span>
          ))}
        </div>
      )}
    </ChartReadout>
  );
}
