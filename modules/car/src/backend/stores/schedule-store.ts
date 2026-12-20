import type { Kysely } from "kysely";
import type { CarDb } from "../db.ts";
import type { ScheduleRow, StoredScheduleRow } from "../model.ts";

const columns = (userId: string, carId: string, row: ScheduleRow, position: number) => ({
  user_id: userId,
  car_id: carId,
  title: row.title,
  interval_km: row.intervalKm,
  interval_months: row.intervalMonths,
  note: row.note,
  source: row.source,
  match_words: row.matchWords,
  position,
});

export function createScheduleStore(db: Kysely<CarDb>) {
  return {
    list: async (userId: string, carId: string): Promise<StoredScheduleRow[]> =>
      (
        await db
          .selectFrom("schedule_item")
          .selectAll()
          .where("user_id", "=", userId)
          .where("car_id", "=", carId)
          .orderBy("position")
          .execute()
      ).map((row) => ({
        id: row.id,
        position: row.position,
        title: row.title,
        intervalKm: row.interval_km,
        intervalMonths: row.interval_months,
        note: row.note,
        source: row.source,
        matchWords: row.match_words,
      })),
    /** the schedule is replaced whole, so that it does not pile up twins */
    replace: async (userId: string, carId: string, rows: readonly ScheduleRow[]): Promise<void> => {
      await db
        .deleteFrom("schedule_item")
        .where("user_id", "=", userId)
        .where("car_id", "=", carId)
        .execute();
      if (rows.length === 0) return;
      await db
        .insertInto("schedule_item")
        .values(rows.map((row, position) => columns(userId, carId, row, position)))
        .execute();
    },
  };
}
