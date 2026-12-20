import { ChartReadout, type ChartMark } from "@mosaic/ui/components/chart-readout";
import { cn } from "@mosaic/ui/lib/utils";
import type { Part } from "./use-spend-parts.ts";

/** one bar cut into the parts of a whole, the legend beside it names them */
export function SplitBar({
  parts,
  label,
  said,
}: {
  parts: readonly Part[];
  label: string;
  said: (part: Part) => string;
}) {
  const marks: ChartMark[] = parts.map((part) => ({ key: part.key, said: said(part) }));
  return (
    // the padding gives a finger more than the height of the bar
    <ChartReadout label={label} marks={marks} listed={false} className="-my-2 py-2">
      {(active) => (
        <div aria-hidden="true" className="bg-track flex h-3 gap-0.5 overflow-hidden rounded-full">
          {parts.map((part) => (
            <span
              key={part.key}
              data-mark={part.key}
              className={cn(part.fill, active !== null && active !== part.key && "opacity-50")}
              style={{ flexGrow: part.value, flexBasis: 0 }}
            />
          ))}
        </div>
      )}
    </ChartReadout>
  );
}
