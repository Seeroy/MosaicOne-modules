import type { Kysely, Selectable } from "kysely";
import type { CarDb } from "../db.ts";
import type { Reminder, ReminderFields } from "../model.ts";

const reminderOf = (row: Selectable<CarDb["reminder"]>): Reminder => ({
  id: row.id,
  carId: row.car_id,
  title: row.title,
  intervalKm: row.interval_km,
  intervalMonths: row.interval_months,
  lastDoneAt: row.last_done_at,
  lastDoneOdometer: row.last_done_odometer,
  active: row.active,
  createdAt: row.created_at,
  snoozedUntil: row.snoozed_until,
  notifiedAt: row.notified_at,
});

const columns = (fields: ReminderFields) => ({
  car_id: fields.carId,
  title: fields.title,
  interval_km: fields.intervalKm,
  interval_months: fields.intervalMonths,
  last_done_at: fields.lastDoneAt,
  last_done_odometer: fields.lastDoneOdometer,
  active: fields.active,
  snoozed_until: fields.snoozedUntil,
});

export function createReminderStore(db: Kysely<CarDb>) {
  const owned = (userId: string) =>
    db.selectFrom("reminder").selectAll().where("user_id", "=", userId);
  return {
    list: async (userId: string, carId: string): Promise<Reminder[]> =>
      (await owned(userId).where("car_id", "=", carId).orderBy("created_at").execute()).map(
        reminderOf,
      ),
    byId: async (userId: string, id: string): Promise<Reminder | null> => {
      const row = await owned(userId).where("id", "=", id).executeTakeFirst();
      return row ? reminderOf(row) : null;
    },
    insert: async (userId: string, fields: ReminderFields): Promise<string> => {
      const row = await db
        .insertInto("reminder")
        .values({
          user_id: userId,
          ...columns(fields),
        })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },
    update: async (userId: string, id: string, fields: ReminderFields): Promise<void> => {
      await db
        .updateTable("reminder")
        // a changed reminder may be told about again
        .set({ ...columns(fields), notified_at: null, updated_at: new Date() })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },
    notified: async (userId: string, id: string, at: Date): Promise<void> => {
      await db
        .updateTable("reminder")
        .set({ notified_at: at })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },
    remove: async (userId: string, id: string): Promise<void> => {
      await db.deleteFrom("reminder").where("user_id", "=", userId).where("id", "=", id).execute();
    },
  };
}
