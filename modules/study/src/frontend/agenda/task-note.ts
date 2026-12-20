import type { Translate } from "@mosaic/sdk";
import type { TaskView } from "../../shared/contract.ts";
import { daysBetween, shortDay, weekday } from "../common/dates.ts";

function whenOf(task: TaskView, today: string, locale: string, t: Translate): string {
  if (task.type === "lab" && task.status === "rework") return t("status.rework");
  const date = task.type === "lab" ? task.dueOn : (task.due?.date ?? null);
  if (task.type === "homework" && task.done) {
    return date === null ? t("due.none") : t("due.until", { date: shortDay(date, locale) });
  }
  if (date === null) {
    if (task.type === "homework" && task.mode === "next_lesson") {
      return t(`due.waitingFor.${task.lessonKind ?? "any"}`);
    }
    return t("due.none");
  }
  const days = daysBetween(today, date);
  if (days < 0) return t("due.late", { n: -days });
  if (days === 0) return t("due.today");
  if (days === 1) return t("due.tomorrow");
  return `${weekday(date, locale)}, ${t("due.in", { n: days })}`;
}

/** the quiet line under a task: its subject, when it is wanted and where it stands */
export function taskNote(task: TaskView, today: string, locale: string, t: Translate): string[] {
  const note = [task.subject, whenOf(task, today, locale, t)];
  if (task.type === "homework" && task.due?.time) note.push(task.due.time);
  if (task.type === "lab" && task.status !== "rework") note.push(t(`status.${task.status}`));
  return note;
}
