import type { OwnerContext } from "@mosaic/sdk";
import { type Board, idOf, type Task } from "../../domain/board.ts";
import type { Mirror } from "../../domain/mirror.ts";
import type { TaskLinkView } from "../../shared/contract.ts";
import { StudyError } from "../errors.ts";
import { itemRef } from "../clients/tasks.ts";
import { loadBoard } from "../load-board.ts";
import type { Services } from "../services.ts";
import { allTasks, itemOf } from "./items.ts";
import { makeTask } from "./mirror.ts";

const found = (board: Board, id: string): Task => {
  const task = allTasks(board).find((item) => idOf(item) === id);
  if (!task)
    throw new StudyError(
      "STUDY_NOT_FOUND",
      "no such lab or homework, take the id from study.overview",
    );
  return task;
};

/** the card of a lab or homework: whether it is in `tasks` and how long it was worked on there */
export async function taskLinkOf(
  services: Services,
  userId: string,
  kind: "lab" | "homework",
  id: string,
): Promise<TaskLinkView> {
  if (!(await services.settings.tasks())) return { state: "off" };
  const [answer, mirror] = await Promise.all([
    services.tasks.list(userId, [itemRef(kind, id)]),
    services.mirrors.get(userId, id),
  ]);
  if (!answer) return { state: "unavailable" };
  const task = answer.tasks.find((item) => item.ref.id === id);
  if (!task) return { state: "none", removed: mirror !== null };
  return {
    state: "linked",
    path: await services.tasks.link(task.id),
    focusMinutes: task.focusMinutes,
  };
}

export interface Sent {
  taskId: string;
  created: boolean;
  kind: "lab" | "homework";
  /** how the pair was before, which "Undo" puts back */
  before: Mirror | null;
}

/** puts a lab or homework into `tasks` now, also one the owner took out of it or one not due yet */
export async function sendToTasks(
  services: Services,
  who: OwnerContext,
  id: string,
): Promise<Sent> {
  if (!(await services.settings.tasks()))
    throw new StudyError("STUDY_TASKS_OFF", "the owner turned showing study work in tasks off");
  const board = await loadBoard(services, who);
  const task = found(board, id);
  const item = itemOf(board, task);
  if (item.done || item.archived)
    throw new StudyError("STUDY_INVALID", "only open work of an open subject goes to tasks");
  const [answer, before] = await Promise.all([
    services.tasks.list(who.userId, [itemRef(item.kind, id)]),
    services.mirrors.get(who.userId, id),
  ]);
  if (!answer) throw new StudyError("STUDY_TASKS_UNAVAILABLE", "the module tasks is not active");
  const [existing] = answer.tasks;
  if (existing) return { taskId: existing.id, created: false, kind: item.kind, before };
  const made = await makeTask(services, who, board, task);
  await services.changed(who.userId);
  return { ...made, kind: item.kind, before };
}

export async function takeBackFromTasks(
  services: Services,
  userId: string,
  id: string,
  sent: { before: Mirror | null; kind: "lab" | "homework" },
): Promise<void> {
  await services.tasks.remove(userId, itemRef(sent.kind, id));
  // without a remembered pair the next sync would make the task again
  const mirror = await services.mirrors.get(userId, id);
  if (sent.before) await services.mirrors.put(userId, sent.before);
  else if (mirror) await services.mirrors.put(userId, { ...mirror, taskId: null });
  await services.changed(userId);
}
