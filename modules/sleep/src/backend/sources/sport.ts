import { z } from "zod";
import type { TrainingDay } from "../../domain/patterns.ts";
import { type Range, shiftDay } from "../../shared/days.ts";
import { SPORT_ID } from "../module.ts";
import type { Services } from "../services.ts";
import { ask } from "./call.ts";

const DayLoads = z.object({
  days: z.array(
    z.object({
      date: z.string(),
      workouts: z.number(),
      level: z.string(),
      planned: z.object({ workouts: z.number(), start: z.string().nullable() }),
    }),
  ),
});

const Workouts = z.object({
  workouts: z.array(z.object({ date: z.string(), time: z.string().nullable() })),
});

const rangeArgs = ({ from, to }: Range) => ({ from, to: shiftDay(to, -1) });

/** how hard each day was and what is planned, from the package of sport when it is installed */
export const dayLoads = async (services: Services, userId: string, range: Range) =>
  (
    await ask(
      services,
      userId,
      { module: SPORT_ID, fn: "dayLoad", args: rangeArgs(range) },
      DayLoads,
    )
  )?.days ?? null;

export async function trainingDays(
  services: Services,
  userId: string,
  range: Range,
): Promise<Map<string, TrainingDay> | null> {
  const [days, done] = await Promise.all([
    dayLoads(services, userId, range),
    ask(services, userId, { module: SPORT_ID, fn: "workouts", args: rangeArgs(range) }, Workouts),
  ]);
  if (!days) return null;
  return new Map(
    days.map((day) => [
      day.date,
      {
        trained: day.workouts > 0,
        hard: day.level === "hard",
        latest:
          done?.workouts
            .flatMap((item) => (item.date === day.date && item.time !== null ? [item.time] : []))
            .toSorted()
            .at(-1) ?? null,
      },
    ]),
  );
}
