import { addDays, type OwnerContext, uuidsOf } from "@mosaic/sdk";
import { activeSnooze, byUrgency, dueProgress, dueStatus } from "../../domain/reminder-status.ts";
import { dayOf, endOfDay } from "../../shared/days.ts";
import { CarError } from "../errors.ts";
import type { ReminderDoneInput, ReminderInput, ReminderSnoozeInput } from "../../shared/input.ts";
import { MAX_REMINDERS_PER_CAR } from "../../shared/limits.ts";
import type { Car, Reminder, ReminderFields } from "../model.ts";
import type { Services } from "../services.ts";
import { findCar, mustBeOwned, mustCar, odometerOf, todayOf } from "./cars.ts";
import { mustMoment } from "./dates.ts";

export async function mustReminder(
  services: Services,
  userId: string,
  id: string,
): Promise<Reminder> {
  const [valid] = uuidsOf([id]);
  const reminder = valid ? await services.reminders.byId(userId, valid) : null;
  if (!reminder) throw new CarError("CAR_NOT_FOUND", `no reminder with the id ${id}`);
  return reminder;
}

const odometerOn = (
  services: Services,
  who: OwnerContext,
  car: Car,
  at: Date,
): Promise<number | null> =>
  odometerOf(services, who.userId, car, endOfDay(dayOf(at, who.timeZone), who.timeZone));

export interface ReminderChange {
  id: string;
  before: ReminderFields | null;
}

const fieldsOfReminder = (reminder: Reminder): ReminderFields => ({
  carId: reminder.carId,
  title: reminder.title,
  intervalKm: reminder.intervalKm,
  intervalMonths: reminder.intervalMonths,
  lastDoneAt: reminder.lastDoneAt,
  lastDoneOdometer: reminder.lastDoneOdometer,
  active: reminder.active,
  snoozedUntil: reminder.snoozedUntil,
});

export async function saveReminder(
  services: Services,
  who: OwnerContext,
  input: ReminderInput,
): Promise<ReminderChange> {
  const before = input.id ? await mustReminder(services, who.userId, input.id) : null;
  const car = before
    ? await mustCar(services, who.userId, before.carId)
    : mustBeOwned(await findCar(services, who.userId, input.car));
  const title = input.title ?? before?.title;
  if (!title) throw new CarError("CAR_MISSING_VALUE", "ask what to remind of");
  const intervalKm = input.intervalKm === undefined ? before?.intervalKm : input.intervalKm;
  const intervalMonths =
    input.intervalMonths === undefined ? before?.intervalMonths : input.intervalMonths;
  if (!intervalKm && !intervalMonths) {
    throw new CarError("CAR_MISSING_VALUE", "ask how often, in kilometres or months");
  }
  // a new reminder counts from today and the present odometer
  const lastDoneAt = input.lastDoneOn
    ? mustMoment(input.lastDoneOn, who)
    : before
      ? before.lastDoneAt
      : services.now();
  const fields: ReminderFields = {
    carId: car.id,
    title,
    intervalKm: intervalKm ?? null,
    intervalMonths: intervalMonths ?? null,
    lastDoneAt,
    lastDoneOdometer:
      input.lastDoneOdometer ??
      before?.lastDoneOdometer ??
      (intervalKm ? await odometerOn(services, who, car, lastDoneAt ?? services.now()) : null),
    active: input.active ?? before?.active ?? true,
    snoozedUntil: before?.snoozedUntil ?? null,
  };
  if (before) {
    await services.reminders.update(who.userId, before.id, fields);
    return { id: before.id, before: fieldsOfReminder(before) };
  }
  if ((await services.reminders.list(who.userId, car.id)).length >= MAX_REMINDERS_PER_CAR) {
    throw new CarError("CAR_LIMIT_REACHED", `at most ${MAX_REMINDERS_PER_CAR} reminders of a car`);
  }
  return { id: await services.reminders.insert(who.userId, fields), before: null };
}

export async function completeReminder(
  services: Services,
  who: OwnerContext,
  input: ReminderDoneInput,
): Promise<ReminderChange> {
  const reminder = await mustReminder(services, who.userId, input.id);
  const car = await mustCar(services, who.userId, reminder.carId);
  const before = fieldsOfReminder(reminder);
  const lastDoneAt = mustMoment(input.date ?? todayOf(services, who), who);
  await services.reminders.update(who.userId, reminder.id, {
    ...before,
    lastDoneAt,
    lastDoneOdometer: input.odometer ?? (await odometerOn(services, who, car, lastDoneAt)),
    snoozedUntil: null,
  });
  return { id: reminder.id, before };
}

/** the reminder keeps quiet for some days and speaks again that morning */
export async function snoozeReminder(
  services: Services,
  who: OwnerContext,
  input: ReminderSnoozeInput,
): Promise<ReminderChange> {
  const reminder = await mustReminder(services, who.userId, input.id);
  const before = fieldsOfReminder(reminder);
  const until = addDays(todayOf(services, who), input.days);
  await services.reminders.update(who.userId, reminder.id, { ...before, snoozedUntil: until });
  return { id: reminder.id, before };
}

export async function undoReminder(
  services: Services,
  userId: string,
  done: ReminderChange,
): Promise<void> {
  if (done.before) await services.reminders.update(userId, done.id, done.before);
  else await services.reminders.remove(userId, done.id);
}

/** one made before any reading counts its distance from the first that came */
async function counted(services: Services, userId: string, reminder: Reminder): Promise<Reminder> {
  if (reminder.intervalKm === null || reminder.lastDoneOdometer !== null) return reminder;
  const since = reminder.lastDoneAt ?? reminder.createdAt;
  return {
    ...reminder,
    lastDoneOdometer: await services.entries.odometerAfter(userId, reminder.carId, since),
  };
}

/** the reminders of a car with where each of them stands, the most pressing first */
export async function reminderStates(
  services: Services,
  who: OwnerContext,
  car: Car,
  pace: number | null,
) {
  const [stored, odometer] = await Promise.all([
    services.reminders.list(who.userId, car.id),
    odometerOf(services, who.userId, car),
  ]);
  const reminders = await Promise.all(
    stored.map((reminder) => counted(services, who.userId, reminder)),
  );
  const now = services.now();
  const today = todayOf(services, who);
  return reminders
    .map((reminder) => {
      const status = dueStatus(reminder, odometer, who.timeZone, pace, now);
      return {
        reminder,
        status,
        progress: dueProgress(reminder, odometer, status.dueAt, now),
        snoozedUntil: activeSnooze(reminder.snoozedUntil, today),
      };
    })
    .toSorted(
      (a, b) =>
        Number(b.reminder.active) - Number(a.reminder.active) || byUrgency(a.status, b.status),
    );
}
