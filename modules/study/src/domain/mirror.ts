import type { LabStatus } from "../shared/states.ts";
import type { DueRule } from "./due.ts";

export type MirrorKind = "lab" | "homework";

/** what both sides of a pair can change */
export interface Shared {
  title: string;
  dueOn: string | null;
  done: boolean;
}

/** a lab or a homework as its task should look */
export interface Item extends Shared {
  id: string;
  kind: MirrorKind;
  /** its subject is closed */
  archived: boolean;
  /** open and worth a place in the list of tasks */
  surfaces: boolean;
}

export interface KeptRule extends Pick<DueRule, "mode" | "dueOn" | "after" | "lessonKind"> {
  /** the date the rule gave when it was replaced */
  date: string | null;
}

export interface Mirror extends Shared {
  itemId: string;
  kind: MirrorKind;
  /** null: the owner deleted the task */
  taskId: string | null;
  rule: KeptRule | null;
}

export interface TaskState extends Shared {
  id: string;
}

export interface Merge {
  type: "merge";
  taskId: string;
  /** to the task */
  push: Partial<Shared>;
  /** to the lab or homework; `dueOn: null` takes the date off */
  pull: Partial<Pick<Shared, "done" | "dueOn">>;
  agreed: Shared;
}

export type Step =
  | { type: "none" }
  | { type: "create" }
  | Merge
  /** the task goes along with what it showed */
  | { type: "remove" }
  | { type: "forget" }
  | { type: "dismiss" };

export const labSurfaces = (lab: { status: LabStatus; dueOn: string | null }): boolean =>
  lab.status !== "submitted" && (lab.dueOn !== null || lab.status !== "not_started");

/** a three-way merge: a side that differs from what was agreed has changed, and the study side wins a clash */
function merge(item: Item, base: Shared, task: TaskState): Merge {
  const push: Partial<Shared> = {};
  const pull: Merge["pull"] = {};
  const agreed: Shared = { title: base.title, dueOn: base.dueOn, done: base.done };

  if (item.done !== base.done) {
    agreed.done = item.done;
    if (task.done !== item.done) push.done = item.done;
  } else if (task.done !== base.done) {
    agreed.done = task.done;
    pull.done = task.done;
  }

  if (item.dueOn !== base.dueOn) {
    agreed.dueOn = item.dueOn;
    if (task.dueOn !== item.dueOn) push.dueOn = item.dueOn;
  } else if (task.dueOn !== base.dueOn && !agreed.done) {
    // done work keeps the day it was done for
    agreed.dueOn = task.dueOn;
    pull.dueOn = task.dueOn;
  }

  // a task may be renamed freely, only a new name in study is carried over
  if (item.title !== base.title) {
    agreed.title = item.title;
    if (task.title !== item.title) push.title = item.title;
  }

  return { type: "merge", taskId: task.id, push, pull, agreed };
}

/** what one pair needs for both sides to agree; running it twice changes nothing the second time */
export function stepOf(
  item: Item | undefined,
  mirror: Mirror | undefined,
  task: TaskState | undefined,
): Step {
  if (!item) {
    if (task) return { type: "remove" };
    // a dismissal outlives the item, so that undoing its removal does not bring the task back
    return mirror && mirror.taskId !== null ? { type: "forget" } : { type: "none" };
  }
  if (item.archived) {
    if (task) return task.done ? { type: "none" } : { type: "remove" };
    return mirror ? { type: "forget" } : { type: "none" };
  }
  // a task nobody remembers is taken over as it stands, so what study says is carried into it
  if (!mirror) {
    if (task) return merge(item, task, task);
    return item.surfaces ? { type: "create" } : { type: "none" };
  }
  if (mirror.taskId === null) return { type: "none" };
  if (!task) return { type: "dismiss" };
  return merge(item, mirror, task);
}
