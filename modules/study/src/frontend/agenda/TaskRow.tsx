import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Checkbox } from "@mosaic/ui/components/ui/checkbox";
import { cn } from "@mosaic/ui/lib/utils";
import { Flask, Paperclip } from "@phosphor-icons/react";
import type { TaskView } from "../../shared/contract.ts";
import { useStudyAction } from "../api/use-study-action.ts";
import { DueMark } from "./DueMark.tsx";
import { taskNote } from "./task-note.ts";

/** One homework or lab; homework is ticked right here, a lab opens to change its status */
export function TaskRow({
  task,
  today,
  onOpen,
}: {
  task: TaskView;
  today: string;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { act, busy } = useStudyAction();
  const title = task.type === "homework" ? task.text : task.title;
  const done = task.type === "homework" && task.done;
  const waiting = task.type === "homework" && task.mode === "next_lesson" && !task.due && !done;

  return (
    <li
      className={cn(
        "rounded-control flex items-center gap-3 border px-2.5 py-2",
        waiting ? "border-border-strong border-dashed" : "border-transparent",
      )}
    >
      <DueMark task={task} />
      <button
        type="button"
        onClick={() => onOpen(task.id)}
        className="focus-visible:ring-ring rounded-small hover:bg-surface-warm flex min-w-0 flex-1 flex-col items-start gap-0.5 px-1.5 py-1 text-left transition-colors outline-none focus-visible:ring-2 motion-reduce:transition-none"
      >
        <span className={cn("line-clamp-2 text-sm font-medium", done && "text-meta line-through")}>
          {title}
        </span>
        <span className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
          {taskNote(task, today, locale, t).join(" · ")}
          {task.files.length > 0 && (
            <span className="flex items-center gap-0.5 font-mono">
              <Paperclip aria-hidden="true" />
              {task.files.length}
              <span className="sr-only">{t("files.title")}</span>
            </span>
          )}
        </span>
      </button>
      {task.type === "homework" ? (
        <Checkbox
          checked={task.done}
          disabled={busy}
          aria-label={t(task.done ? "homework.reopen" : "homework.complete", { text: title })}
          className="mr-1.5 size-5"
          onCheckedChange={(checked) =>
            void act("study.complete_homework", { id: task.id, done: checked })
          }
        />
      ) : (
        <Flask weight="duotone" className="text-meta mr-1.5 size-5 shrink-0" aria-hidden="true" />
      )}
    </li>
  );
}
