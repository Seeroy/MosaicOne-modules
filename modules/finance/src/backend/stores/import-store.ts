import { type Kysely, type Selectable, sql } from "kysely";
import type { FinanceDb, KeptRow } from "../db.ts";

export interface Import {
  id: string;
  accountId: string;
  fileName: string;
  rows: KeptRow[];
  status: "preview" | "applied" | "reverted";
  added: number;
  appliedAt: Date | null;
}

export type DoneImport = Omit<Import, "rows">;

type DoneRow = Pick<
  Selectable<FinanceDb["statement_import"]>,
  "id" | "account_id" | "file_name" | "status" | "added" | "applied_at"
>;

const doneOf = (row: DoneRow): DoneImport => ({
  id: row.id,
  accountId: row.account_id,
  fileName: row.file_name,
  status: row.status,
  added: row.added,
  appliedAt: row.applied_at,
});

export function createImportStore(db: Kysely<FinanceDb>) {
  return {
    async keep(
      userId: string,
      accountId: string,
      fileName: string,
      rows: readonly KeptRow[],
    ): Promise<string> {
      // files looked at and never added are not kept for long
      await db
        .deleteFrom("statement_import")
        .where("user_id", "=", userId)
        .where("status", "=", "preview")
        .where("created_at", "<", sql<Date>`now() - interval '1 day'`)
        .execute();
      const row = await db
        .insertInto("statement_import")
        .values({
          user_id: userId,
          account_id: accountId,
          file_name: fileName,
          rows: JSON.stringify(rows),
        })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async get(userId: string, id: string): Promise<Import | null> {
      const row = await db
        .selectFrom("statement_import")
        .selectAll()
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return row ? { ...doneOf(row), rows: row.rows } : null;
    },

    /** moves an import on only from the state it is expected in, so that two taps add it once */
    async move(
      userId: string,
      id: string,
      from: Import["status"],
      to: Import["status"],
      added: number,
    ): Promise<boolean> {
      const result = await db
        .updateTable("statement_import")
        .set({ status: to, added, applied_at: to === "preview" ? null : new Date() })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .where("status", "=", from)
        .executeTakeFirst();
      return result.numUpdatedRows === 1n;
    },

    /** without the lines of the files, which may be thousands */
    async done(userId: string, limit: number): Promise<DoneImport[]> {
      const rows = await db
        .selectFrom("statement_import")
        .select(["id", "account_id", "file_name", "status", "added", "applied_at"])
        .where("user_id", "=", userId)
        .where("status", "<>", "preview")
        .orderBy("applied_at", "desc")
        .limit(limit)
        .execute();
      return rows.map(doneOf);
    },
  };
}
