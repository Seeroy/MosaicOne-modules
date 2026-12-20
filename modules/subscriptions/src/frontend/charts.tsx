import type { Tone } from "../catalog.ts";
import { SERIES_TONE } from "@mosaic/ui/lib/series";
import { cn } from "@mosaic/ui/lib/utils";

export interface Slice {
  key: string;
  label: string;
  value: number;
  tone: Tone;
}

const R = 42;
const LENGTH = 2 * Math.PI * R;

/** a ring cut into shares; the figure in the middle is the whole */
export function Donut({
  slices,
  center,
  note,
  label,
}: {
  slices: readonly Slice[];
  center: string;
  note: string;
  label: string;
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  let offset = 0;
  return (
    <div className="relative mx-auto size-44 shrink-0">
      <svg viewBox="0 0 100 100" role="img" aria-label={label} className="size-full -rotate-90">
        <circle cx="50" cy="50" r={R} fill="none" strokeWidth="10" className="stroke-track" />
        {total > 0 &&
          slices.map((slice) => {
            const share = (slice.value / total) * LENGTH;
            const circle = (
              <circle
                key={slice.key}
                cx="50"
                cy="50"
                r={R}
                fill="none"
                strokeWidth="10"
                strokeDasharray={`${Math.max(share - 1, 0)} ${LENGTH}`}
                strokeDashoffset={-offset}
                className={cn("[stroke:var(--tone)]", SERIES_TONE[slice.tone])}
              />
            );
            offset += share;
            return circle;
          })}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="text-lg font-semibold tabular-nums">{center}</span>
        <span className="text-muted-foreground text-xs">{note}</span>
      </div>
    </div>
  );
}

/** a column for each month; the tallest one fills the height */
export function MonthBars({
  months,
  format,
}: {
  months: ReadonlyArray<{ key: string; label: string; value: number; current: boolean }>;
  format: (value: number) => string;
}) {
  const top = Math.max(...months.map((month) => month.value), 1);
  return (
    <ol className="grid h-44 grid-flow-col auto-cols-fr items-end gap-1.5 sm:gap-2.5">
      {months.map((month) => (
        <li
          key={month.key}
          className="group/bar flex h-full min-w-0 flex-col items-center justify-end gap-1.5"
          title={`${month.label}: ${format(month.value)}`}
        >
          <span className="text-meta hidden text-[10px] tabular-nums group-hover/bar:block">
            {format(month.value)}
          </span>
          <span
            aria-hidden="true"
            style={{ height: `${Math.max((month.value / top) * 100, month.value > 0 ? 3 : 0)}%` }}
            className={cn(
              "w-full max-w-9 rounded-t-[6px] bg-[color-mix(in_oklab,var(--accent)_45%,transparent)] transition-[height] duration-300 motion-reduce:transition-none",
              month.current && "bg-accent",
              month.value === 0 && "bg-track min-h-0.5",
            )}
          />
          <span className="text-muted-foreground w-full truncate text-center text-[11px]">
            {month.label}
          </span>
          <span className="sr-only">{format(month.value)}</span>
        </li>
      ))}
    </ol>
  );
}
