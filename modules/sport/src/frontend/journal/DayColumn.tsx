import { useLocale } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import type { JournalWeek } from "../../shared/contract.ts";
import { dayText, weekdayName } from "../common/dates.ts";
import { KIND_ICON } from "../common/kind-look.ts";

const MAX_ICONS = 3;

/** One day of the week: its load as a bar, done filled and planned outlined, and the kinds under it */
export function DayColumn({
  day,
  scale,
  today,
  said,
  selected,
  onSelect,
}: {
  day: JournalWeek["days"][number];
  /** the load a full bar stands for */
  scale: number;
  today: string;
  /** the day with its load in words */
  said: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const locale = useLocale();
  const shown = day.workouts.filter((workout) => workout.status !== "skipped");
  const height = (load: number): string => `${(load / scale) * 100}%`;
  return (
    <button
      type="button"
      aria-pressed={selected}
      data-mark={day.date}
      aria-label={said}
      onClick={onSelect}
      className={cn(
        "rounded-control focus-visible:ring-ring flex min-w-0 cursor-pointer flex-col items-center gap-1.5 border px-1 py-2 transition-colors outline-none focus-visible:ring-2 motion-reduce:transition-none",
        selected ? "border-primary bg-accent-soft" : "hover:bg-surface-warm border-transparent",
      )}
    >
      <span className="text-meta text-[11px] uppercase">{weekdayName(day.date, locale)}</span>
      <span
        className={cn(
          "font-mono text-sm tabular-nums",
          day.date === today && "text-accent-text font-semibold underline underline-offset-4",
        )}
      >
        {dayText(day.date, locale, { day: "numeric" })}
      </span>
      <span className="text-muted-foreground h-4 font-mono text-[11px] tabular-nums">
        {day.load > 0 ? day.load : ""}
      </span>
      <span
        data-anchor=""
        className="flex h-24 w-full max-w-6 flex-col justify-end gap-0.5"
        aria-hidden="true"
      >
        {day.plannedLoad > 0 && (
          <span
            className="border-primary min-h-1.5 rounded-t-[4px] border border-dashed"
            style={{ height: height(day.plannedLoad) }}
          />
        )}
        {day.load > 0 && (
          <span
            className={cn("bg-primary min-h-1.5", day.plannedLoad === 0 && "rounded-t-[4px]")}
            style={{ height: height(day.load) }}
          />
        )}
        <span className="bg-border-strong h-px shrink-0" />
      </span>
      <span className="text-muted-foreground flex h-4 items-center gap-0.5" aria-hidden="true">
        {shown.slice(0, MAX_ICONS).map((workout) => {
          const IconComponent = KIND_ICON[workout.kind];
          return (
            <IconComponent
              key={workout.id}
              weight="duotone"
              className={cn("size-3.5", workout.status === "done" && "text-accent-text")}
            />
          );
        })}
      </span>
    </button>
  );
}
