import { clipLine, type OwnerContext } from "@mosaic/sdk";
import { type Board, dueDateOf, idOf, isOpen, subjectOf, type Task } from "../../domain/board.ts";
import { type Item, labSurfaces } from "../../domain/mirror.ts";
import { MAX_TASK_TITLE } from "../../shared/limits.ts";
import { subjectName } from "../present.ts";
import { titleOf } from "../words.ts";

export const fullTitle = (board: Board, task: Task): string =>
  `${subjectName(board, subjectOf(task))}: ${titleOf(task)}`;

export function itemOf(board: Board, task: Task): Item {
  const subject = subjectOf(task);
  const open = isOpen(task);
  return {
    id: idOf(task),
    kind: task.type,
    title: clipLine(fullTitle(board, task), MAX_TASK_TITLE),
    dueOn: dueDateOf(task),
    done: !open,
    archived: board.subjects.some((item) => item.id === subject && item.archived),
    surfaces: task.type === "homework" ? open : labSurfaces(task.lab),
  };
}

/** every lab and homework, those of closed subjects included */
export const allTasks = (board: Board): Task[] => [
  ...board.homework.map((homework): Task => ({ type: "homework", homework })),
  ...board.labs.map((lab): Task => ({ type: "lab", lab })),
];

export const whoOf = (
  userId: string,
  owner: { timeZone: string; locale: string },
): OwnerContext => ({
  userId,
  ...owner,
});
