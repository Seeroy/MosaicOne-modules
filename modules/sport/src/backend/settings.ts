import { z } from "zod";
import { isTime } from "../shared/days.ts";
import type { Hub } from "./hub.ts";

const clock = z.string().refine(isTime);

const Settings = z.object({
  weeklySessions: z.coerce.number().int().min(1).max(7).catch(3),
  sessionMinutes: z.coerce.number().int().min(10).max(600).catch(60),
  preferredTime: clock.nullable().catch(null),
  dayStart: clock.catch("07:00"),
  dayEnd: clock.catch("22:00"),
});

export type Settings = z.output<typeof Settings>;

/** a value the owner never set, or set to nonsense, falls back to the usual one */
export async function readSettings(ctx: Hub): Promise<Settings> {
  const keys = Settings.keyof().options;
  const values = await Promise.all(keys.map(async (key) => [key, await ctx.config.get(key)]));
  return Settings.parse(Object.fromEntries(values));
}
