import { useLocale, useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import type { WorkoutView } from "../../shared/contract.ts";
import { exerciseLine, formatMinutes } from "../../shared/format.ts";
import { dayText } from "../common/dates.ts";
import { KindMark } from "../common/KindMark.tsx";
import { PlanActions } from "./PlanActions.tsx";
import { RecordBadge } from "./RecordBadge.tsx";

const MAX_LINES = 3;

export function WorkoutRow({
  workout,
  today,
  onOpen,
}: {
  workout: WorkoutView;
  today: string;
  onOpen: (workout: WorkoutView) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const planned = workout.status === "planned";
  const lines = workout.exercises.filter((exercise) => exercise.sets.length > 0);
  const length = `${workout.estimated ? "~" : ""}${formatMinutes(workout.duration, locale)}`;
  return (
    <li className="border-border flex flex-wrap items-center gap-x-2 gap-y-1 border-b py-2.5 last:border-b-0">
      <button
        type="button"
        onClick={() => onOpen(workout)}
        className="focus-visible:ring-ring rounded-control hover:bg-surface-warm flex min-w-52 flex-1 cursor-pointer items-start gap-3 p-1 text-left transition-colors outline-none focus-visible:ring-2 motion-reduce:transition-none"
      >
        <KindMark kind={workout.kind} planned={planned || workout.status === "skipped"} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={cn(
              "truncate text-sm font-medium",
              workout.status === "skipped" && "text-muted-foreground line-through",
            )}
          >
            {workout.title}
          </span>
          {lines.slice(0, MAX_LINES).map((exercise, index) => (
            <span
              // an exercise may stand in a workout twice
              // oxlint-disable-next-line react/no-array-index-key
              key={`${exercise.exerciseId}/${index}`}
              className="text-muted-foreground truncate font-mono text-xs"
            >
              {exerciseLine(exercise, locale)}
            </span>
          ))}
          {lines.length > MAX_LINES && (
            <span className="text-meta text-xs">
              {t("row.more", { n: lines.length - MAX_LINES })}
            </span>
          )}
          <RecordBadge exercises={workout.exercises} />
        </span>
        <span className="flex shrink-0 flex-col items-end gap-0.5 font-mono text-xs tabular-nums">
          <span className={cn(workout.overdue && "text-danger")}>
            {dayText(workout.date, locale)}
            {workout.time && ` ${workout.time}`}
          </span>
          <span className="text-meta">{length}</span>
          {workout.status !== "done" && (
            <span className={cn("font-sans", workout.overdue ? "text-danger" : "text-meta")}>
              {workout.overdue ? t("row.overdue") : t(`status.${workout.status}`)}
            </span>
          )}
        </span>
      </button>
      {planned && <PlanActions workout={workout} today={today} />}
    </li>
  );
}
