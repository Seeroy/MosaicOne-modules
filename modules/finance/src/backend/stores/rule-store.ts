import type { Kysely, Selectable } from "kysely";
import type { Rule } from "../../domain/model.ts";
import type { FinanceDb } from "../db.ts";

const ruleOf = (row: Selectable<FinanceDb["rule"]>): Rule => ({
  id: row.id,
  pattern: row.pattern,
  categoryId: row.category_id,
});

export function createRuleStore(db: Kysely<FinanceDb>) {
  return {
    async list(userId: string): Promise<Rule[]> {
      const rows = await db
        .selectFrom("rule")
        .selectAll()
        .where("user_id", "=", userId)
        .orderBy("pattern")
        .execute();
      return rows.map(ruleOf);
    },

    /** one rule per pattern: a new category takes the place of the old */
    async put(userId: string, pattern: string, categoryId: string, id?: string): Promise<Rule> {
      const row = await db
        .insertInto("rule")
        .values({ user_id: userId, pattern, category_id: categoryId, ...(id && { id }) })
        .onConflict((conflict) =>
          conflict.columns(["user_id", "pattern"]).doUpdateSet({ category_id: categoryId }),
        )
        .returningAll()
        .executeTakeFirstOrThrow();
      return ruleOf(row);
    },

    async remove(userId: string, id: string): Promise<void> {
      await db.deleteFrom("rule").where("user_id", "=", userId).where("id", "=", id).execute();
    },
  };
}
