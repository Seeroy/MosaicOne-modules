import { type AutomationDefinition, defineAutomation, type ModuleCtx, todayIn } from "@mosaic/sdk";
import { syncTasks } from "./actions/mirror.ts";
import { TASKS } from "./clients/tasks.ts";
import { MODULE_ID } from "./module.ts";
import type { Services } from "./services.ts";

export const OWN_CHANGE = `${MODULE_ID}/study.changed`;
export const TASK_CHANGE = `${TASKS}/tasks.sourced_changed`;

/** both sides poke, and every poke runs the same comparison */
export function followChanges(events: ModuleCtx["events"], services: Services): void {
  for (const type of [OWN_CHANGE, TASK_CHANGE]) {
    events.on(type, async ({ userId }) => {
      await syncTasks(services, userId);
    });
  }
}

/** nothing tells of a class moved in the calendar, so the dates are compared on the clock too */
export function syncAutomations(services: Services): AutomationDefinition[] {
  const at = (key: string, cron: string, title: { ru: string; en: string }) =>
    defineAutomation({
      key,
      title,
      trigger: { cron, timeZone: "user" },
      run: ({ ctx }) => syncTasks(services, ctx.userId),
    });
  return [
    at("tasks-morning", "0 5 * * *", {
      ru: "Сверить учёбу с задачами утром",
      en: "Match study with tasks in the morning",
    }),
    at("tasks-afternoon", "0 17 * * *", {
      ru: "Сверить учёбу с задачами днём",
      en: "Match study with tasks in the afternoon",
    }),
  ];
}

/** the work written down before `tasks` was there is picked up on the first look at the screen of a day */
export async function askForSync(
  services: Services,
  userId: string,
  timeZone: string,
): Promise<void> {
  if (!(await services.settings.tasks())) return;
  const today = todayIn(timeZone, services.now());
  if ((await services.ctx.kv.get(userId, "tasks:asked")) === today) return;
  // set before asking: the answer makes the screen read again
  await services.ctx.kv.set(userId, "tasks:asked", today);
  await services.changed(userId);
}
