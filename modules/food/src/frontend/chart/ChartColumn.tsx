import { cn } from "@mosaic/ui/lib/utils";

export interface ColumnData {
  key: string;
  /** what stands under it, empty on columns too close to their neighbours to be named */
  tick: string;
  /** everything the tooltip and the screen reader say */
  said: string;
  /** from the bottom up */
  segments: ReadonlyArray<{ key: string; value: number; fill: string }>;
  latest: boolean;
}

export function ChartColumn({ column, ceiling }: { column: ColumnData; ceiling: number }) {
  const total = column.segments.reduce((sum, segment) => sum + segment.value, 0);
  return (
    <li className="flex min-w-0 flex-1 flex-col items-center">
      <button
        type="button"
        data-mark={column.key}
        aria-label={column.said}
        className="rounded-small focus-visible:ring-ring flex h-40 w-full cursor-default flex-col items-center justify-end outline-none hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] focus-visible:ring-2"
      >
        <span
          data-anchor=""
          className={cn(
            "flex w-full max-w-6 flex-col-reverse gap-0.5 transition-[height] duration-300 motion-reduce:transition-none",
            !column.latest && "opacity-80",
          )}
          style={{ height: `${Math.min(100, (total / ceiling) * 100)}%` }}
        >
          {column.segments.map(
            (segment) =>
              segment.value > 0 && (
                <span
                  key={segment.key}
                  className={cn("block min-h-px w-full basis-0 last:rounded-t-[4px]", segment.fill)}
                  style={{ flexGrow: segment.value }}
                />
              ),
          )}
        </span>
      </button>
      <span
        aria-hidden="true"
        className="text-meta mt-1.5 h-4 font-mono text-[10px] whitespace-nowrap"
      >
        {column.tick}
      </span>
    </li>
  );
}
