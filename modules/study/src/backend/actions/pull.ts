import type { OwnerContext } from "@mosaic/sdk";
import type { Task } from "../../domain/board.ts";
import type { KeptRule, Merge, Mirror } from "../../domain/mirror.ts";
import type { Services } from "../services.ts";
import { setHomeworkDone } from "./homework.ts";
import { setLab } from "./labs.ts";

/** ticked or reopened in `tasks`; a lab goes back to the status it was handed in from */
async function pullDone(services: Services, who: OwnerContext, task: Task, done: boolean) {
  if (task.type === "homework") {
    await setHomeworkDone(services, who, task.homework.id, done);
    return;
  }
  const lab = await services.labs.get(who.userId, task.lab.id);
  const status = done ? "submitted" : (lab?.previousStatus ?? "ready");
  await setLab(services, who, { id: task.lab.id, status });
}

/**
 * A day moved in `tasks`. A homework "to the next lesson" gets a date of its own, and the rule it had
 * is kept, so that moving the day back (an undo) brings the rule back too
 */
async function pullDue(
  services: Services,
  who: OwnerContext,
  task: Task,
  dueOn: string | null,
  mirror: Pick<Mirror, "dueOn" | "rule">,
): Promise<KeptRule | null> {
  if (task.type === "lab") {
    await setLab(services, who, { id: task.lab.id, due: dueOn });
    return null;
  }
  const { id, mode, dueOn: own, after, lessonKind } = task.homework;
  const kept = mirror.rule;
  if (kept && kept.date === dueOn) {
    const { date: _date, ...rule } = kept;
    await services.homework.update(who.userId, id, rule);
    await services.changed(who.userId);
    return null;
  }
  await services.homework.update(who.userId, id, {
    mode: dueOn === null ? "none" : "date",
    dueOn,
    after: null,
    lessonKind: null,
  });
  await services.changed(who.userId);
  return kept ?? { mode, dueOn: own, after, lessonKind, date: mirror.dueOn };
}

/** writes into study what `tasks` changed; returns the rule to remember for the pair */
export async function pull(
  services: Services,
  who: OwnerContext,
  task: Task,
  step: Merge,
  mirror: Mirror | undefined,
): Promise<KeptRule | null> {
  const { done, dueOn } = step.pull;
  if (done !== undefined) await pullDone(services, who, task, done);
  // a date study has changed itself ends the story of the replaced rule
  const rule = step.push.dueOn === undefined ? (mirror?.rule ?? null) : null;
  if (dueOn === undefined) return rule;
  return pullDue(services, who, task, dueOn, { dueOn: mirror?.dueOn ?? null, rule });
}
