import { ChartReadout } from "@mosaic/ui/components/chart-readout";
import { cn } from "@mosaic/ui/lib/utils";
import { pathOf, pointsOf } from "./points.ts";

export interface LineValue {
  key: string;
  value: number;
  /** what the point says when it is looked at */
  said: string;
}

/** one measure over time with a dashed line for its average */
export function AreaLine({
  values,
  average,
  label,
}: {
  values: readonly LineValue[];
  average: number | undefined;
  label: string;
}) {
  const known = values.map((item) => item.value);
  const points = pointsOf(known, average === undefined ? [] : [average]);
  const mean = average === undefined ? undefined : pointsOf([average], known)[0];
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return null;
  const guide = (active: string | null) => {
    const at = points[values.findIndex((item) => item.key === active)];
    return (
      at && (
        <span
          className="border-border-strong absolute inset-y-0 border-l"
          style={{ left: `${at.x}%` }}
        />
      )
    );
  };
  return (
    <ChartReadout label={label} marks={values} className="mx-2">
      {(active) => (
        <div aria-hidden="true" className="relative h-40">
          {guide(active)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="relative size-full">
            <path
              d={`${pathOf(points)} L${last.x} 100 L${first.x} 100 Z`}
              className="fill-accent-soft"
            />
            <path
              d={pathOf(points)}
              fill="none"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              className="stroke-primary"
            />
            {mean && (
              <path
                d={`M0 ${mean.y} L100 ${mean.y}`}
                strokeDasharray="4 4"
                vectorEffect="non-scaling-stroke"
                className="stroke-foreground opacity-50"
              />
            )}
          </svg>
          {values.map((item, index) => (
            <span
              key={item.key}
              data-mark={item.key}
              className="absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center"
              style={{ left: `${points[index]?.x}%`, top: `${points[index]?.y}%` }}
            >
              <span
                data-anchor=""
                className={cn(
                  "bg-primary ring-surface-solid size-2 rounded-full ring-2",
                  active === item.key && "outline-primary size-3 outline-2 outline-offset-2",
                )}
              />
            </span>
          ))}
        </div>
      )}
    </ChartReadout>
  );
}
