import { likePattern, uuidsOf } from "@mosaic/sdk";
import type { Kysely, Selectable } from "kysely";
import { asleepOf, type Night, type NightRecord } from "../../domain/night.ts";
import type { Range } from "../../shared/days.ts";
import type { Source } from "../../shared/kinds.ts";
import type { SleepDb } from "../db.ts";

const nightOfRow = (row: Selectable<SleepDb["night"]>): Night => {
  const record: NightRecord = {
    date: row.date,
    bedTime: row.bed_time,
    wakeTime: row.wake_time,
    asleepMinutes: row.asleep_minutes,
    awakeMinutes: row.awake_minutes,
    awakenings: row.awakenings,
    deepMinutes: row.deep_minutes,
    remMinutes: row.rem_minutes,
    lightMinutes: row.light_minutes,
    heartRateAvg: row.heart_rate_avg,
    heartRateMin: row.heart_rate_min,
    feeling: row.feeling,
    note: row.note,
  };
  return { ...record, id: row.id, source: row.source, asleep: asleepOf(record) ?? 0 };
};

const rowOf = (record: NightRecord) => ({
  date: record.date,
  bed_time: record.bedTime,
  wake_time: record.wakeTime,
  asleep_minutes: record.asleepMinutes,
  awake_minutes: record.awakeMinutes,
  awakenings: record.awakenings,
  deep_minutes: record.deepMinutes,
  rem_minutes: record.remMinutes,
  light_minutes: record.lightMinutes,
  heart_rate_avg: record.heartRateAvg,
  heart_rate_min: record.heartRateMin,
  feeling: record.feeling,
  note: record.note,
});

export function createNightStore(db: Kysely<SleepDb>) {
  const owned = (userId: string) =>
    db.selectFrom("night").selectAll().where("user_id", "=", userId);

  return {
    async byDate(userId: string, date: string): Promise<Night | null> {
      const row = await owned(userId).where("date", "=", date).executeTakeFirst();
      return row ? nightOfRow(row) : null;
    },

    async byIds(userId: string, ids: readonly string[]): Promise<Night[]> {
      const known = uuidsOf(ids);
      if (known.length === 0) return [];
      return (await owned(userId).where("id", "in", known).execute()).map(nightOfRow);
    },

    /** oldest first */
    async range(userId: string, { from, to }: Range): Promise<Night[]> {
      const rows = await owned(userId)
        .where("date", ">=", from)
        .where("date", "<", to)
        .orderBy("date")
        .execute();
      return rows.map(nightOfRow);
    },

    async latest(userId: string, upTo: string): Promise<Night | null> {
      const row = await owned(userId)
        .where("date", "<=", upTo)
        .orderBy("date", "desc")
        .limit(1)
        .executeTakeFirst();
      return row ? nightOfRow(row) : null;
    },

    /** by the words of a note or a piece of the date, the newest first */
    async find(userId: string, words: string, limit: number): Promise<Night[]> {
      let query = owned(userId);
      if (words.trim() !== "") {
        const pattern = likePattern(words.trim());
        query = query.where((eb) =>
          eb.or([eb("note", "ilike", pattern), eb("date", "ilike", pattern)]),
        );
      }
      return (await query.orderBy("date", "desc").limit(limit).execute()).map(nightOfRow);
    },

    /** one night a day; `id` brings a removed night back as the same record */
    async put(
      userId: string,
      record: NightRecord,
      source: Source,
      now: Date,
      id?: string,
    ): Promise<Night> {
      const values = { ...rowOf(record), source, updated_at: now };
      const row = await db
        .insertInto("night")
        .values({ ...values, user_id: userId, ...(id && { id }) })
        .onConflict((conflict) => conflict.columns(["user_id", "date"]).doUpdateSet(values))
        .returningAll()
        .executeTakeFirstOrThrow();
      return nightOfRow(row);
    },

    /** rewrites the night with this id, its day included */
    async replace(userId: string, id: string, record: NightRecord, now: Date): Promise<boolean> {
      const result = await db
        .updateTable("night")
        .set({ ...rowOf(record), source: "manual", updated_at: now })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numUpdatedRows > 0n;
    },

    async remove(userId: string, id: string): Promise<boolean> {
      const result = await db
        .deleteFrom("night")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
