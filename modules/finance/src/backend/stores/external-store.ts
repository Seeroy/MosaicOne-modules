import type { Kysely } from "kysely";
import type { FinanceDb } from "../db.ts";

export function createExternalStore(db: Kysely<FinanceDb>) {
  return {
    async operationOf(userId: string, key: string): Promise<string | null> {
      const row = await db
        .selectFrom("external_expense")
        .select("operation_id")
        .where("user_id", "=", userId)
        .where("key", "=", key)
        .executeTakeFirst();
      return row?.operation_id ?? null;
    },

    async keep(userId: string, key: string, operationId: string): Promise<void> {
      await db
        .insertInto("external_expense")
        .values({ user_id: userId, key, operation_id: operationId })
        .execute();
    },
  };
}
