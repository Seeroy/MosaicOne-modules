import { z } from "zod";
import { TASKS_ID } from "../module.ts";
import type { Services } from "../services.ts";
import { ask } from "./call.ts";

const Today = z.object({
  tasks: z.array(
    z.object({
      done: z.boolean(),
      estimateMinutes: z.number().nullable().catch(null),
    }),
  ),
});

/** how much waits by a day, counted only: the titles of tasks stay with their module */
export async function tasksDue(
  services: Services,
  userId: string,
  date: string,
): Promise<{ count: number; minutes: number } | null> {
  const found = await ask(
    services,
    userId,
    { module: TASKS_ID, fn: "getToday", args: { date } },
    Today,
  );
  if (!found) return null;
  const open = found.tasks.filter((task) => !task.done);
  return {
    count: open.length,
    minutes: open.reduce((total, task) => total + (task.estimateMinutes ?? 0), 0),
  };
}
