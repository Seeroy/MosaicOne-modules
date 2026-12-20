import type { Kysely, Selectable } from "kysely";
import type { Category, Rule } from "../../domain/model.ts";
import type { CategoryFields, RuleFields } from "../../shared/input.ts";
import { nameKey } from "../../shared/names.ts";
import type { ScreenTimeDb } from "../db.ts";

const categoryOfRow = (row: Selectable<ScreenTimeDb["category"]>): Category => ({
  id: row.id,
  name: row.name,
  color: row.color,
  position: row.position,
});

const ruleOfRow = (row: Selectable<ScreenTimeDb["rule"]>): Rule => ({
  id: row.id,
  pattern: row.pattern,
  key: row.key,
  match: row.match,
  categoryId: row.category_id,
});

/** categories and the rules that put apps into them */
export function createBookStore(db: Kysely<ScreenTimeDb>) {
  const categories = db.selectFrom("category").selectAll();
  const rules = db.selectFrom("rule").selectAll();
  return {
    async categories(userId: string): Promise<Category[]> {
      const rows = await categories
        .where("user_id", "=", userId)
        .orderBy("position")
        .orderBy("created_at")
        .execute();
      return rows.map(categoryOfRow);
    },

    async rules(userId: string): Promise<Rule[]> {
      const rows = await rules.where("user_id", "=", userId).orderBy("key").execute();
      return rows.map(ruleOfRow);
    },

    /** null when a category of that name is already there */
    async addCategory(
      userId: string,
      fields: Omit<CategoryFields, "id">,
      position: number,
    ): Promise<Category | null> {
      const row = await db
        .insertInto("category")
        .values({
          user_id: userId,
          name: fields.name,
          key: nameKey(fields.name),
          color: fields.color,
          position,
        })
        .onConflict((conflict) => conflict.columns(["user_id", "key"]).doNothing())
        .returningAll()
        .executeTakeFirst();
      return row ? categoryOfRow(row) : null;
    },

    async changeCategory(userId: string, id: string, fields: CategoryFields): Promise<boolean> {
      const result = await db
        .updateTable("category")
        .set({ name: fields.name, key: nameKey(fields.name), color: fields.color })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numUpdatedRows > 0n;
    },

    /** its rules and limits go with it */
    async removeCategory(userId: string, id: string): Promise<boolean> {
      const result = await db
        .deleteFrom("category")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },

    /** one rule per pattern: a newer one moves the pattern to its category */
    async putRule(userId: string, fields: RuleFields): Promise<Rule> {
      const key = nameKey(fields.pattern);
      const values = {
        pattern: fields.pattern,
        match: fields.match,
        category_id: fields.categoryId,
      };
      const row = await db
        .insertInto("rule")
        .values({ user_id: userId, key, ...values })
        .onConflict((conflict) => conflict.columns(["user_id", "key"]).doUpdateSet(values))
        .returningAll()
        .executeTakeFirstOrThrow();
      return ruleOfRow(row);
    },

    async removeRule(userId: string, id: string): Promise<boolean> {
      const result = await db
        .deleteFrom("rule")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
