import type { Kysely, Selectable } from "kysely";
import { BUILTIN } from "../../domain/categories.ts";
import type { Category } from "../../domain/model.ts";
import type { FinanceDb } from "../db.ts";

export type CategoryFields = Omit<Category, "id">;

const categoryOf = (row: Selectable<FinanceDb["category"]>): Category => ({
  id: row.id,
  kind: row.kind,
  builtin: row.builtin,
  name: row.name,
  icon: row.icon,
  archived: row.archived,
});

export function createCategoryStore(db: Kysely<FinanceDb>) {
  return {
    async list(userId: string): Promise<Category[]> {
      const rows = await db
        .selectFrom("category")
        .selectAll()
        .where("user_id", "=", userId)
        .orderBy("created_at")
        .orderBy("id")
        .execute();
      return rows.map(categoryOf);
    },

    /** the categories the package brings, for an owner who has none yet */
    async seed(userId: string): Promise<void> {
      await db
        .insertInto("category")
        .values(
          BUILTIN.map((item) => ({
            user_id: userId,
            kind: item.kind,
            builtin: item.key,
            name: null,
            icon: item.icon,
            archived: false,
          })),
        )
        .onConflict((conflict) => conflict.doNothing())
        .execute();
    },

    async insert(userId: string, fields: CategoryFields, id?: string): Promise<Category> {
      const row = await db
        .insertInto("category")
        .values({ ...fields, user_id: userId, ...(id && { id }) })
        .returningAll()
        .executeTakeFirstOrThrow();
      return categoryOf(row);
    },

    async update(userId: string, id: string, fields: CategoryFields): Promise<void> {
      await db
        .updateTable("category")
        .set(fields)
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async remove(userId: string, id: string): Promise<void> {
      await db.deleteFrom("category").where("user_id", "=", userId).where("id", "=", id).execute();
    },
  };
}
