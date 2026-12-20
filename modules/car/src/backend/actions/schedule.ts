import type { OwnerContext } from "@mosaic/sdk";
import { dayOf, endOfDay } from "../../shared/days.ts";
import type { ScheduleBody } from "../../shared/input.ts";
import type { ScheduleView } from "../../shared/contract.ts";
import { MAX_REMINDERS_PER_CAR } from "../../shared/limits.ts";
import type { z } from "zod";
import type { Car, ScheduleRow } from "../model.ts";
import type { Services } from "../services.ts";
import type { Stores } from "../stores/index.ts";
import { findCar, mustBeOwned, odometerOf } from "./cars.ts";
import { jobOf, lastDone } from "./maintenance.ts";
import { same } from "./values.ts";

export async function replaceSchedule(
  stores: Stores,
  userId: string,
  fields: z.output<typeof ScheduleBody>,
): Promise<{ id: string; updated: boolean }> {
  const car = mustBeOwned(await findCar(stores, userId, fields.car));
  const updated = (await stores.schedule.list(userId, car.id)).length > 0;
  await stores.schedule.replace(
    userId,
    car.id,
    fields.items.map((item) => ({
      title: item.title,
      intervalKm: item.intervalKm ?? null,
      intervalMonths: item.intervalMonths ?? null,
      note: item.note || null,
      source: fields.source ?? "manual",
      matchWords: item.matchWords ?? [],
    })),
  );
  return { id: car.id, updated };
}

/** the schedule with what the journal and the reminders know about each line */
export async function scheduleViews(
  services: Services,
  who: OwnerContext,
  car: Car,
): Promise<ScheduleView[]> {
  const [rows, journal, reminders] = await Promise.all([
    services.schedule.list(who.userId, car.id),
    services.entries.journal(who.userId, car.id),
    services.reminders.list(who.userId, car.id),
  ]);
  return rows.map((row) => {
    const done = lastDone(jobOf(row.title, rows), journal);
    return {
      title: row.title,
      intervalKm: row.intervalKm,
      intervalMonths: row.intervalMonths,
      note: row.note,
      source: row.source,
      matchWords: row.matchWords,
      lastDoneOn: done && dayOf(done.at, who.timeZone),
      lastDoneOdometer: done?.odometer ?? null,
      reminded: reminders.some((reminder) => same(reminder.title, row.title)),
    };
  });
}

const wantsReminder = (row: ScheduleRow): boolean =>
  row.intervalKm !== null || row.intervalMonths !== null;

/** a reminder for every line that has an interval and none yet, counted from when the journal saw it done */
export async function remindFromSchedule(
  services: Services,
  who: OwnerContext,
  ref: string | undefined,
): Promise<{ carId: string; ids: string[]; titles: string[] }> {
  const car = mustBeOwned(await findCar(services, who.userId, ref));
  const [rows, journal, reminders] = await Promise.all([
    services.schedule.list(who.userId, car.id),
    services.entries.journal(who.userId, car.id),
    services.reminders.list(who.userId, car.id),
  ]);
  const missing = rows
    .filter(wantsReminder)
    .filter((row) => !reminders.some((reminder) => same(reminder.title, row.title)))
    .slice(0, Math.max(0, MAX_REMINDERS_PER_CAR - reminders.length));
  const ids = await services.atomic(async (stores) => {
    const made: string[] = [];
    for (const row of missing) {
      const done = lastDone(jobOf(row.title, rows), journal);
      const doneAt = done?.at ?? services.now();
      const until = endOfDay(dayOf(doneAt, who.timeZone), who.timeZone);
      made.push(
        await stores.reminders.insert(who.userId, {
          carId: car.id,
          title: row.title,
          intervalKm: row.intervalKm,
          intervalMonths: row.intervalMonths,
          lastDoneAt: doneAt,
          lastDoneOdometer: done?.odometer ?? (await odometerOf(stores, who.userId, car, until)),
          active: true,
          snoozedUntil: null,
        }),
      );
    }
    return made;
  });
  return { carId: car.id, ids, titles: missing.map((row) => row.title) };
}
