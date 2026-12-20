import type { OwnerContext } from "@mosaic/sdk";
import { doneBy, type Job } from "../../domain/match.ts";
import { dayOf, endOfDay } from "../../shared/days.ts";
import type { Entry, EntryFields, Item, Reminder, ScheduleRow } from "../model.ts";
import type { Stores } from "../stores/index.ts";
import { same } from "./values.ts";

export const jobOf = (title: string, schedule: readonly ScheduleRow[]): Job => ({
  title,
  words: schedule.find((row) => same(row.title, title))?.matchWords ?? [],
});

type Work = Pick<EntryFields, "type" | "title"> & { items: readonly Item[] };

/** the lines of a record that may say what was done; only work on the car counts */
export const linesOf = ({ type, title, items }: Work): string[] =>
  type === "repair" || type === "tires"
    ? [title ?? "", ...items.map((item) => item.name)].filter(Boolean)
    : [];

/** the reminders of the car whose job a record says was done, and that were not done later */
export async function satisfiedBy(
  stores: Pick<Stores, "reminders" | "schedule">,
  who: OwnerContext,
  record: Work & Pick<EntryFields, "carId" | "at">,
): Promise<Reminder[]> {
  const lines = linesOf(record);
  if (lines.length === 0) return [];
  const [reminders, schedule] = await Promise.all([
    stores.reminders.list(who.userId, record.carId),
    stores.schedule.list(who.userId, record.carId),
  ]);
  const day = dayOf(record.at, who.timeZone);
  return reminders.filter(
    (reminder) =>
      reminder.active &&
      (!reminder.lastDoneAt || dayOf(reminder.lastDoneAt, who.timeZone) <= day) &&
      doneBy(jobOf(reminder.title, schedule), lines),
  );
}

/** counts the maintenance from the record that did it */
export async function completeBy(
  stores: Stores,
  who: OwnerContext,
  record: Work & Pick<EntryFields, "carId" | "at" | "odometer">,
): Promise<string[]> {
  const done = await satisfiedBy(stores, who, record);
  if (done.length === 0) return [];
  const odometer =
    record.odometer ??
    (await stores.entries.odometerBefore(
      who.userId,
      record.carId,
      endOfDay(dayOf(record.at, who.timeZone), who.timeZone),
    ));
  for (const reminder of done) {
    await stores.reminders.update(who.userId, reminder.id, {
      carId: reminder.carId,
      title: reminder.title,
      intervalKm: reminder.intervalKm,
      intervalMonths: reminder.intervalMonths,
      active: reminder.active,
      lastDoneAt: record.at,
      lastDoneOdometer: odometer ?? reminder.lastDoneOdometer,
      snoozedUntil: null,
    });
  }
  return done.map((reminder) => reminder.title);
}

/** the latest record of the journal that did each job; `journal` is oldest first */
export function lastDone(job: Job, journal: readonly Entry[]): Entry | null {
  return journal.findLast((entry) => doneBy(job, linesOf(entry))) ?? null;
}
