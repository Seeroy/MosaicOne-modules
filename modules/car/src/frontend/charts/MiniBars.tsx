import { ChartReadout, type ChartMark } from "@mosaic/ui/components/chart-readout";
import { cn } from "@mosaic/ui/lib/utils";

export interface MiniValue extends ChartMark {
  value: number;
}

/** the last months as small bars inside a tile that opens the full figures */
export function MiniBars({ values, label }: { values: readonly MiniValue[]; label: string }) {
  const top = Math.max(...values.map((item) => item.value), 1);
  return (
    <ChartReadout label={label} marks={values} keys="passive">
      {(active) => (
        <span aria-hidden="true" className="flex h-8 items-end gap-0.5">
          {values.map((item, index) => (
            <span key={item.key} data-mark={item.key} className="flex h-full flex-1 items-end">
              <span
                data-anchor=""
                className={cn(
                  "block min-h-0.5 w-full rounded-t-[3px] transition-[height] duration-300 motion-reduce:transition-none starting:h-0!",
                  index === values.length - 1 || active === item.key
                    ? "bg-primary"
                    : "bg-accent-soft",
                )}
                style={{ height: `${(item.value / top) * 100}%` }}
              />
            </span>
          ))}
        </span>
      )}
    </ChartReadout>
  );
}
