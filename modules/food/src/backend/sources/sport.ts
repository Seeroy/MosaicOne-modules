import { z } from "zod";
import type { Training } from "../../shared/contract.ts";
import { type Range, shiftDay } from "../../shared/days.ts";
import { Time } from "../../shared/input.ts";
import { TRAINING_LEVELS } from "../../shared/kinds.ts";
import { SPORT_ID } from "../module.ts";
import type { Services } from "../services.ts";
import { ask } from "./call.ts";

const DayLoads = z.object({
  days: z.array(
    z.object({
      date: z.string(),
      level: z.enum(TRAINING_LEVELS),
      planned: z.object({ workouts: z.number(), start: Time.nullable().catch(null) }),
    }),
  ),
});

/** how hard each day was and what is planned, from the package of sport; null when it is not there */
export async function trainingOf(
  services: Services,
  userId: string,
  { from, to }: Range,
): Promise<Map<string, Training> | null> {
  const answer = await ask(
    services,
    userId,
    { module: SPORT_ID, fn: "dayLoad", args: { from, to: shiftDay(to, -1) } },
    DayLoads,
  );
  if (!answer) return null;
  return new Map(
    answer.days.map((day) => [
      day.date,
      { level: day.level, planned: day.planned.workouts > 0, plannedStart: day.planned.start },
    ]),
  );
}
