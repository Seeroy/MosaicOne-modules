import type { Kysely } from "kysely";
import type { Range } from "../../shared/days.ts";
import type { FoodDb } from "../db.ts";

export function createWaterStore(db: Kysely<FoodDb>) {
  return {
    /** millilitres by day */
    async totals(userId: string, { from, to }: Range): Promise<Map<string, number>> {
      const rows = await db
        .selectFrom("water")
        .select(["date", (eb) => eb.fn.sum("ml").as("ml")])
        .where("user_id", "=", userId)
        .where("date", ">=", from)
        .where("date", "<", to)
        .groupBy("date")
        .execute();
      return new Map(rows.map((row) => [row.date, Number(row.ml)]));
    },

    async add(userId: string, date: string, ml: number, now: Date): Promise<string> {
      const row = await db
        .insertInto("water")
        .values({ user_id: userId, date, ml, created_at: now })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async remove(userId: string, id: string): Promise<boolean> {
      const result = await db
        .deleteFrom("water")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },

    /** takes the latest glass of a day back, false when the day has none */
    async removeLast(userId: string, date: string): Promise<boolean> {
      const row = await db
        .selectFrom("water")
        .select("id")
        .where("user_id", "=", userId)
        .where("date", "=", date)
        .orderBy("created_at", "desc")
        .orderBy("id", "desc")
        .limit(1)
        .executeTakeFirst();
      return row ? this.remove(userId, row.id) : false;
    },
  };
}
