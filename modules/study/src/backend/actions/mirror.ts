import type { OwnerContext } from "@mosaic/sdk";
import { type Board, idOf, type Task } from "../../domain/board.ts";
import { type Mirror, type Step, stepOf, type TaskState } from "../../domain/mirror.ts";
import { MAX_TASK_NOTES } from "../../shared/limits.ts";
import { itemRef, type NewTask } from "../clients/tasks.ts";
import { loadBoard } from "../load-board.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { allTasks, fullTitle, itemOf, whoOf } from "./items.ts";
import { pull } from "./pull.ts";

export type Synced = { status: "off" | "unavailable" } | { status: "done"; changed: number };

export function newTaskOf(board: Board, task: Task, locale: string): NewTask {
  const item = itemOf(board, task);
  const full = fullTitle(board, task);
  const words = wordsOf(locale);
  return {
    title: item.title,
    // a title that had to be cut keeps the whole text beside it
    notes: full === item.title ? "" : full.slice(0, MAX_TASK_NOTES),
    dueOn: item.dueOn,
    list: words.module,
    label: words.module,
  };
}

/** makes the task of a lab or homework and remembers the pair */
export async function makeTask(
  services: Services,
  who: OwnerContext,
  board: Board,
  task: Task,
): Promise<{ taskId: string; created: boolean }> {
  const item = itemOf(board, task);
  const wanted = newTaskOf(board, task, who.locale);
  const made = await services.tasks.create(who.userId, itemRef(item.kind, item.id), wanted);
  await services.mirrors.put(who.userId, {
    itemId: item.id,
    kind: item.kind,
    taskId: made.id,
    title: item.title,
    dueOn: item.dueOn,
    done: false,
    rule: null,
  });
  return { taskId: made.id, created: made.created };
}

interface Pair {
  task: Task | undefined;
  mirror: Mirror | undefined;
  shown: TaskState | undefined;
}

async function apply(
  services: Services,
  who: OwnerContext,
  board: Board,
  itemId: string,
  { task, mirror }: Pair,
  step: Step,
): Promise<boolean> {
  const kind = task?.type ?? mirror?.kind;
  if (!kind) return false;
  const ref = itemRef(kind, itemId);
  switch (step.type) {
    case "none":
      return false;
    case "create":
      if (task) await makeTask(services, who, board, task);
      return true;
    case "remove":
      await services.tasks.remove(who.userId, ref);
      await services.mirrors.remove(who.userId, itemId);
      return true;
    case "forget":
      await services.mirrors.remove(who.userId, itemId);
      return false;
    case "dismiss":
      if (mirror) await services.mirrors.put(who.userId, { ...mirror, taskId: null });
      return true;
    case "merge": {
      if (!task) return false;
      const rule = await pull(services, who, task, step, mirror);
      const pushed = Object.keys(step.push).length > 0;
      if (pushed) await services.tasks.update(who.userId, ref, step.push);
      const next: Mirror = { itemId, kind, taskId: step.taskId, ...step.agreed, rule };
      const same = mirror && JSON.stringify(mirror) === JSON.stringify(next);
      if (!same) await services.mirrors.put(who.userId, next);
      return pushed || Object.keys(step.pull).length > 0;
    }
    default:
      return step satisfies never;
  }
}

/**
 * Makes labs, homework and their tasks agree. It reads both sides as they are now, so it does not
 * matter what woke it, how often or in which order
 */
export const syncTasks = (services: Services, userId: string): Promise<Synced> =>
  // two runs at once could each write the pair back as the other one had not seen it
  services.inTurn(userId, () => compare(services, userId));

async function compare(services: Services, userId: string): Promise<Synced> {
  if (!(await services.settings.tasks())) return { status: "off" };
  // the pairs are read first: a task made meanwhile is then in the answer, and not taken for deleted
  const mirrors = await services.mirrors.list(userId);
  const answer = await services.tasks.list(userId);
  if (!answer) return { status: "unavailable" };
  const who = whoOf(userId, answer.owner);
  const board = await loadBoard(services, who);
  const tasks = new Map(allTasks(board).map((task) => [idOf(task), task]));
  const paired = new Map(mirrors.map((mirror) => [mirror.itemId, mirror]));
  const shown = new Map(answer.tasks.map((task) => [task.ref.id, task]));
  let changed = 0;
  for (const itemId of new Set([...tasks.keys(), ...paired.keys(), ...shown.keys()])) {
    const pair = { task: tasks.get(itemId), mirror: paired.get(itemId), shown: shown.get(itemId) };
    const item = pair.task && itemOf(board, pair.task);
    const step = stepOf(item, pair.mirror, pair.shown);
    const kind = pair.shown?.ref.entity;
    // a task of an item that is gone and was never paired is still ours to take away
    if (!pair.task && !pair.mirror && (kind === "lab" || kind === "homework")) {
      await services.tasks.remove(userId, itemRef(kind, itemId));
      changed += 1;
    } else if (await apply(services, who, board, itemId, pair, step)) changed += 1;
  }
  return { status: "done", changed };
}

/**
 * The labs and homework `tasks` is showing right now: study then leaves them out of its own counter,
 * brief and calendar layer, which would otherwise say everything twice
 */
export async function mirroredIds(services: Services, userId: string): Promise<Set<string>> {
  if (!(await services.settings.tasks())) return new Set();
  const paired = (await services.mirrors.list(userId)).filter((mirror) => mirror.taskId !== null);
  const [first] = paired;
  if (!first?.taskId || (await services.tasks.link(first.taskId)) === null) return new Set();
  return new Set(paired.map((mirror) => mirror.itemId));
}
