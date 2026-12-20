import { ChartReadout } from "@mosaic/ui/components/chart-readout";
import { cn } from "@mosaic/ui/lib/utils";
import type { MiniValue } from "./MiniBars.tsx";
import { pathOf, pointsOf } from "./points.ts";

export function MiniLine({ values, label }: { values: readonly MiniValue[]; label: string }) {
  if (values.length < 2) return <span className="block h-8" />;
  const points = pointsOf(values.map((item) => item.value));
  return (
    <ChartReadout label={label} marks={values} keys="passive">
      {(active) => (
        <span aria-hidden="true" className="relative block h-8">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full">
            <path
              d={pathOf(points)}
              fill="none"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              className="stroke-primary"
            />
          </svg>
          {values.map((item, index) => (
            <span
              key={item.key}
              data-mark={item.key}
              className={cn(
                "bg-primary ring-surface-solid absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2",
                active !== item.key && "opacity-0",
              )}
              style={{ left: `${points[index]?.x}%`, top: `${points[index]?.y}%` }}
            />
          ))}
        </span>
      )}
    </ChartReadout>
  );
}
