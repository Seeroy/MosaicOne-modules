import { z } from "zod";
import { TIME } from "../shared/clock.ts";
import { ADVICE_MODES } from "../shared/kinds.ts";
import type { Hub } from "./hub.ts";

const Settings = z.object({
  targetHours: z.coerce.number().min(4).max(12).catch(8),
  wakeTime: z.string().regex(TIME).nullable().catch(null),
  prepMinutes: z.coerce.number().int().min(0).max(240).catch(60),
  fallAsleepMinutes: z.coerce.number().int().min(0).max(120).catch(15),
  eveningAdvice: z.enum(ADVICE_MODES).catch("early"),
  showInCalendar: z.boolean().catch(true),
});

export type Settings = z.output<typeof Settings> & { targetMinutes: number };

/** a value the owner never set, or set to nonsense, falls back to the usual one */
export async function readSettings(ctx: Pick<Hub, "config">): Promise<Settings> {
  const keys = Settings.keyof().options;
  const values = await Promise.all(keys.map(async (key) => [key, await ctx.config.get(key)]));
  // coercion would read an unset number as zero, which is a valid answer for some of them
  const found = Settings.parse(Object.fromEntries(values.filter(([, value]) => value !== null)));
  return { ...found, targetMinutes: Math.round(found.targetHours * 60) };
}
