import { useLocale, useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import { ArrowUUpLeft, HourglassMedium, Infinity as NoDate } from "@phosphor-icons/react";
import type { TaskView } from "../../shared/contract.ts";
import { dayNumber, monthShort } from "../common/dates.ts";

/** the date rail on the left of a row: the day, or why there is none */
export function DueMark({ task }: { task: TaskView }) {
  const t = useT();
  const locale = useLocale();
  const date = task.type === "lab" ? task.dueOn : (task.due?.date ?? null);
  const waiting =
    task.type === "homework" && !task.done && task.mode === "next_lesson" && date === null;
  const rework = task.type === "lab" && task.status === "rework";

  if (date === null) {
    const Glyph = rework ? ArrowUUpLeft : waiting ? HourglassMedium : NoDate;
    const label = rework ? t("status.rework") : waiting ? t("due.waiting") : t("due.none");
    return (
      <span
        className={cn(
          "rounded-small bg-surface-warm grid size-11 shrink-0 place-items-center",
          rework ? "text-warn" : "text-meta",
        )}
      >
        <Glyph weight="duotone" className="size-5" aria-hidden="true" />
        <span className="sr-only">{label}</span>
      </span>
    );
  }
  return (
    <span
      className={cn(
        "rounded-small flex size-11 shrink-0 flex-col items-center justify-center font-mono leading-none",
        task.debt ? "bg-surface-warm text-danger" : "bg-accent-soft text-accent-text",
      )}
    >
      <span className="text-base font-semibold">{dayNumber(date)}</span>
      <span className="mt-0.5 text-[10px]">{monthShort(date, locale)}</span>
    </span>
  );
}
