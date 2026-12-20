import type { z } from "zod";
import { type Goals, type GoalsPatchSchema, GoalsSchema } from "../../shared/input.ts";
import type { Services } from "../services.ts";

const KEY = "goals";

export async function readGoals(services: Services, userId: string): Promise<Goals> {
  const stored = GoalsSchema.safeParse((await services.ctx.kv.get(userId, KEY)) ?? {});
  return stored.success ? stored.data : GoalsSchema.parse({});
}

export async function writeGoals(services: Services, userId: string, goals: Goals): Promise<void> {
  await services.ctx.kv.set(userId, KEY, goals);
  await services.changed(userId);
}

/** a goal named null is dropped, one left out stays */
export async function changeGoals(
  services: Services,
  userId: string,
  patch: z.output<typeof GoalsPatchSchema>,
): Promise<{ before: Goals; goals: Goals }> {
  const before = await readGoals(services, userId);
  const named = Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined),
  );
  const goals = GoalsSchema.parse({ ...before, ...named });
  await writeGoals(services, userId, goals);
  return { before, goals };
}
