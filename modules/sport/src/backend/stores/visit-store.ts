import type { Kysely, Selectable } from "kysely";
import type { Visit } from "../../domain/gym/model.ts";
import type { SportDb } from "../db.ts";

export type VisitRecord = Omit<Visit, "id">;

export interface VisitFilter {
  /** from this day on */
  from?: string | undefined;
  /** up to this day, inclusive */
  to?: string | undefined;
  limit?: number | undefined;
}

const visitOfRow = (row: Selectable<SportDb["visit"]>): Visit => ({
  id: row.id,
  date: row.day,
  ordinal: row.ordinal,
  time: row.start_time,
  membershipId: row.membership_id,
  workoutId: row.workout_id,
  ownsWorkout: row.owns_workout,
  note: row.note,
});

const columnsOf = (record: VisitRecord) => ({
  day: record.date,
  ordinal: record.ordinal,
  start_time: record.time,
  membership_id: record.membershipId,
  workout_id: record.workoutId,
  owns_workout: record.ownsWorkout,
  note: record.note,
});

export function createVisitStore(db: Kysely<SportDb>) {
  const own = (userId: string) => db.selectFrom("visit").selectAll().where("user_id", "=", userId);

  return {
    /** newest first */
    async list(userId: string, filter: VisitFilter = {}): Promise<Visit[]> {
      let query = own(userId);
      if (filter.from) query = query.where("day", ">=", filter.from);
      if (filter.to) query = query.where("day", "<=", filter.to);
      if (filter.limit) query = query.limit(filter.limit);
      const rows = await query.orderBy("day", "desc").orderBy("ordinal", "desc").execute();
      return rows.map(visitOfRow);
    },

    async byIds(userId: string, ids: readonly string[]): Promise<Visit[]> {
      if (ids.length === 0) return [];
      return (await own(userId).where("id", "in", ids).execute()).map(visitOfRow);
    },

    async get(userId: string, id: string): Promise<Visit | null> {
      const row = await own(userId).where("id", "=", id).executeTakeFirst();
      return row ? visitOfRow(row) : null;
    },

    async byWorkout(userId: string, workoutId: string): Promise<Visit | null> {
      const row = await own(userId).where("workout_id", "=", workoutId).executeTakeFirst();
      return row ? visitOfRow(row) : null;
    },

    /** how many visits are charged to each membership */
    async charged(userId: string): Promise<Map<string, number>> {
      const rows = await db
        .selectFrom("visit")
        .select(({ fn }) => ["membership_id", fn.countAll().as("count")])
        .where("user_id", "=", userId)
        .where("membership_id", "is not", null)
        .groupBy("membership_id")
        .execute();
      return new Map(rows.map((row) => [row.membership_id ?? "", Number(row.count)]));
    },

    /** `id` brings a visit back under the id links point at */
    async insert(userId: string, record: VisitRecord, id?: string): Promise<string> {
      const row = await db
        .insertInto("visit")
        .values({ ...(id && { id }), user_id: userId, ...columnsOf(record) })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async update(userId: string, id: string, record: VisitRecord): Promise<void> {
      await db
        .updateTable("visit")
        .set(columnsOf(record))
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async remove(userId: string, id: string): Promise<boolean> {
      const result = await db
        .deleteFrom("visit")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
