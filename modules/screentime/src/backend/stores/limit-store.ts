import type { Kysely, Selectable } from "kysely";
import type { Limit } from "../../domain/model.ts";
import type { LimitFields } from "../../shared/input.ts";
import type { LimitPeriod } from "../../shared/kinds.ts";
import type { ScreenTimeDb } from "../db.ts";

const limitOfRow = (row: Selectable<ScreenTimeDb["usage_limit"]>): Limit => ({
  id: row.id,
  categoryId: row.category_id,
  period: row.period,
  minutes: row.minutes,
  channel: row.channel,
  enabled: row.enabled,
});

export function createLimitStore(db: Kysely<ScreenTimeDb>) {
  const list = async (userId: string): Promise<Limit[]> => {
    const rows = await db
      .selectFrom("usage_limit")
      .selectAll()
      .where("user_id", "=", userId)
      .orderBy("created_at")
      .execute();
    return rows.map(limitOfRow);
  };

  const find = async (
    userId: string,
    categoryId: string | null,
    period: LimitPeriod,
  ): Promise<Limit | null> =>
    (await list(userId)).find(
      (limit) => limit.categoryId === categoryId && limit.period === period,
    ) ?? null;

  return {
    list,
    find,

    /** one limit per category and period, a newer one takes its place */
    async put(userId: string, fields: LimitFields): Promise<Limit> {
      const values = {
        minutes: fields.minutes,
        channel: fields.channel,
        enabled: fields.enabled,
      };
      const row = await db
        .insertInto("usage_limit")
        .values({
          user_id: userId,
          category_id: fields.categoryId,
          period: fields.period,
          ...values,
        })
        .onConflict((conflict) =>
          conflict.columns(["user_id", "category_id", "period"]).doUpdateSet(values),
        )
        .returningAll()
        .executeTakeFirstOrThrow();
      return limitOfRow(row);
    },

    async remove(userId: string, id: string): Promise<boolean> {
      const result = await db
        .deleteFrom("usage_limit")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },

    /** true for the first claim of a limit in a period */
    async claimWarning(limitId: string, periodStart: string): Promise<boolean> {
      const row = await db
        .insertInto("warning")
        .values({ limit_id: limitId, period_start: periodStart })
        .onConflict((conflict) => conflict.doNothing())
        .returning("limit_id")
        .executeTakeFirst();
      return row !== undefined;
    },

    async dropWarning(limitId: string, periodStart: string): Promise<void> {
      await db
        .deleteFrom("warning")
        .where("limit_id", "=", limitId)
        .where("period_start", "=", periodStart)
        .execute();
    },

    /** a limit that was changed may warn again */
    async forgetWarnings(limitId: string): Promise<void> {
      await db.deleteFrom("warning").where("limit_id", "=", limitId).execute();
    },
  };
}
