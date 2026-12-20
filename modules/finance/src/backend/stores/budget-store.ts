import type { Kysely, Selectable } from "kysely";
import type { Budget } from "../../domain/model.ts";
import type { FinanceDb } from "../db.ts";

export type BudgetFields = Omit<Budget, "id">;

const budgetOf = (row: Selectable<FinanceDb["budget"]>): Budget => ({
  id: row.id,
  categoryId: row.category_id,
  amount: Number(row.amount),
  currency: row.currency,
});

export function createBudgetStore(db: Kysely<FinanceDb>) {
  return {
    async list(userId: string): Promise<Budget[]> {
      const rows = await db
        .selectFrom("budget")
        .selectAll()
        .where("user_id", "=", userId)
        .orderBy("created_at")
        .orderBy("id")
        .execute();
      return rows.map(budgetOf);
    },

    async insert(userId: string, fields: BudgetFields, id?: string): Promise<Budget> {
      const row = await db
        .insertInto("budget")
        .values({
          user_id: userId,
          category_id: fields.categoryId,
          amount: fields.amount,
          currency: fields.currency,
          ...(id && { id }),
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      return budgetOf(row);
    },

    async update(userId: string, id: string, fields: BudgetFields): Promise<void> {
      await db
        .updateTable("budget")
        .set({ amount: fields.amount, currency: fields.currency })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async remove(userId: string, id: string): Promise<void> {
      await db.deleteFrom("budget").where("user_id", "=", userId).where("id", "=", id).execute();
    },

    /** the thresholds of a month the owner has been told about */
    async told(userId: string, budgetId: string, month: string): Promise<Set<number>> {
      const rows = await db
        .selectFrom("budget_notice")
        .select("threshold")
        .where("user_id", "=", userId)
        .where("budget_id", "=", budgetId)
        .where("month", "=", month)
        .execute();
      return new Set(rows.map((row) => Number(row.threshold)));
    },

    async tell(
      userId: string,
      budgetId: string,
      month: string,
      thresholds: readonly number[],
    ): Promise<void> {
      if (thresholds.length === 0) return;
      await db
        .insertInto("budget_notice")
        .values(
          thresholds.map((threshold) => ({
            user_id: userId,
            budget_id: budgetId,
            month,
            threshold,
          })),
        )
        .onConflict((conflict) => conflict.doNothing())
        .execute();
    },

    async forget(
      userId: string,
      budgetId: string,
      month: string,
      thresholds: readonly number[],
    ): Promise<void> {
      if (thresholds.length === 0) return;
      await db
        .deleteFrom("budget_notice")
        .where("user_id", "=", userId)
        .where("budget_id", "=", budgetId)
        .where("month", "=", month)
        .where("threshold", "in", thresholds)
        .execute();
    },
  };
}
