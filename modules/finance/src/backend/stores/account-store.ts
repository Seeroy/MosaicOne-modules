import type { Kysely, Selectable } from "kysely";
import { sql } from "kysely";
import type { Account } from "../../domain/model.ts";
import type { FinanceDb } from "../db.ts";

export type AccountFields = Omit<Account, "id">;

export interface Movement {
  /** minor units the operations added to the account */
  change: number;
  operations: number;
}

const accountOf = (row: Selectable<FinanceDb["account"]>): Account => ({
  id: row.id,
  name: row.name,
  kind: row.kind,
  currency: row.currency,
  opening: Number(row.opening),
  isDefault: row.is_default,
  archived: row.archived,
});

const columnsOf = (fields: AccountFields) => ({
  name: fields.name,
  kind: fields.kind,
  currency: fields.currency,
  opening: fields.opening,
  is_default: fields.isDefault,
  archived: fields.archived,
});

export function createAccountStore(db: Kysely<FinanceDb>) {
  const clearDefault = async (userId: string): Promise<void> => {
    await db
      .updateTable("account")
      .set({ is_default: false })
      .where("user_id", "=", userId)
      .where("is_default", "=", true)
      .execute();
  };
  return {
    async list(userId: string): Promise<Account[]> {
      const rows = await db
        .selectFrom("account")
        .selectAll()
        .where("user_id", "=", userId)
        .orderBy("is_default", "desc")
        .orderBy("created_at")
        .orderBy("id")
        .execute();
      return rows.map(accountOf);
    },

    async insert(userId: string, fields: AccountFields, id?: string): Promise<Account> {
      if (fields.isDefault) await clearDefault(userId);
      const row = await db
        .insertInto("account")
        .values({ ...columnsOf(fields), user_id: userId, ...(id && { id }) })
        .returningAll()
        .executeTakeFirstOrThrow();
      return accountOf(row);
    },

    async update(userId: string, id: string, fields: AccountFields): Promise<void> {
      if (fields.isDefault) await clearDefault(userId);
      await db
        .updateTable("account")
        .set(columnsOf(fields))
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async setDefault(userId: string, id: string): Promise<void> {
      await clearDefault(userId);
      await db
        .updateTable("account")
        .set({ is_default: true })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async remove(userId: string, id: string): Promise<void> {
      await db.deleteFrom("account").where("user_id", "=", userId).where("id", "=", id).execute();
    },

    /** what the operations did to each account, both ends of a transfer */
    async movements(userId: string): Promise<Map<string, Movement>> {
      const { rows } = await sql<{ account: string; change: string; operations: string }>`
        SELECT account, sum(change) AS change, count(*) AS operations FROM (
          SELECT account_id AS account, CASE WHEN kind = 'income' THEN amount ELSE -amount END AS change
          FROM operation WHERE user_id = ${userId}
          UNION ALL
          SELECT to_account_id, to_amount FROM operation WHERE user_id = ${userId} AND to_account_id IS NOT NULL
        ) AS moved GROUP BY account
      `.execute(db);
      return new Map(
        rows.map((row) => [
          row.account,
          { change: Number(row.change), operations: Number(row.operations) },
        ]),
      );
    },
  };
}
