import { cn } from "@mosaic/ui/lib/utils";

export interface ColumnData {
  key: string;
  /** what stands under the column */
  tick: string;
  /** all a screen reader hears of it */
  said: string;
  total: number;
  /** from the bottom up */
  segments: ReadonlyArray<{ key: string; value: number; fill: string }>;
}

export function Column({
  column,
  top,
  selected,
  onSelect,
}: {
  column: ColumnData;
  top: number;
  selected: boolean;
  onSelect: (key: string) => void;
}) {
  return (
    <li className="flex min-w-7 flex-1 flex-col items-center">
      <button
        type="button"
        data-mark={column.key}
        aria-label={column.said}
        aria-pressed={selected}
        onClick={() => onSelect(column.key)}
        className={cn(
          "rounded-small focus-visible:ring-ring flex h-40 w-full cursor-pointer flex-col items-center justify-end outline-none focus-visible:ring-2",
          selected && "bg-accent-soft",
        )}
      >
        <span
          data-anchor=""
          className="flex w-full max-w-6 flex-col-reverse gap-0.5 overflow-hidden rounded-t-[4px] transition-[height] duration-300 motion-reduce:transition-none starting:h-0!"
          style={{ height: `${(column.total / top) * 100}%` }}
        >
          {column.segments.map(
            (segment) =>
              segment.value > 0 && (
                <span
                  key={segment.key}
                  className={cn("block min-h-px w-full basis-0", segment.fill)}
                  style={{ flexGrow: segment.value }}
                />
              ),
          )}
        </span>
      </button>
      <span aria-hidden="true" className="text-meta mt-1.5 font-mono text-[10px] whitespace-nowrap">
        {column.tick}
      </span>
    </li>
  );
}
