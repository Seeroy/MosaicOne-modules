import { likePattern } from "@mosaic/sdk";
import type { Kysely, Selectable } from "kysely";
import type { Operation, Spent } from "../../domain/model.ts";
import type { Currency } from "../../shared/currencies.ts";
import type { OperationKind } from "../../shared/kinds.ts";
import type { FinanceDb } from "../db.ts";

export type OperationFields = Omit<Operation, "id">;

export interface OperationFilter {
  from?: string | undefined;
  to?: string | undefined;
  kind?: OperationKind | undefined;
  /** either end of a transfer */
  accountId?: string | undefined;
  /** null for those without one */
  categoryId?: string | null | undefined;
  query?: string | undefined;
  ids?: readonly string[] | undefined;
}

type Row = Selectable<FinanceDb["operation"]> & { currency: Currency };

const operationOf = (row: Row): Spent => ({
  id: row.id,
  kind: row.kind,
  date: row.day,
  time: row.time,
  accountId: row.account_id,
  amount: Number(row.amount),
  toAccountId: row.to_account_id,
  toAmount: row.to_amount === null ? null : Number(row.to_amount),
  categoryId: row.category_id,
  merchant: row.merchant,
  note: row.note,
  source: row.source,
  receiptKey: row.receipt_key,
  importId: row.import_id,
  importKey: row.import_key,
  currency: row.currency,
});

const columnsOf = (fields: OperationFields) => ({
  kind: fields.kind,
  day: fields.date,
  time: fields.time,
  account_id: fields.accountId,
  amount: fields.amount,
  to_account_id: fields.toAccountId,
  to_amount: fields.toAmount,
  category_id: fields.categoryId,
  merchant: fields.merchant,
  note: fields.note,
  source: fields.source,
  receipt_key: fields.receiptKey,
  import_id: fields.importId,
  import_key: fields.importKey,
});

// a statement is written in batches that stay under the limit of parameters of one query
const BATCH = 500;

export function createOperationStore(db: Kysely<FinanceDb>) {
  const filtered = (userId: string, filter: OperationFilter) => {
    let query = db
      .selectFrom("operation")
      .innerJoin("account", "account.id", "operation.account_id")
      .where("operation.user_id", "=", userId);
    const { from, to, kind, accountId, categoryId, query: words, ids } = filter;
    if (from) query = query.where("day", ">=", from);
    if (to) query = query.where("day", "<=", to);
    if (kind) query = query.where("operation.kind", "=", kind);
    if (accountId) {
      query = query.where((eb) =>
        eb.or([eb("account_id", "=", accountId), eb("to_account_id", "=", accountId)]),
      );
    }
    if (categoryId === null) {
      query = query.where("category_id", "is", null).where("operation.kind", "<>", "transfer");
    } else if (categoryId) query = query.where("category_id", "=", categoryId);
    if (words) {
      const like = likePattern(words);
      query = query.where((eb) =>
        eb.or([eb("merchant", "ilike", like), eb("note", "ilike", like)]),
      );
    }
    if (ids) query = query.where("operation.id", "in", ids.length > 0 ? ids : [null]);
    return query;
  };

  const list = async (
    userId: string,
    filter: OperationFilter = {},
    limit?: number,
  ): Promise<Spent[]> => {
    let query = filtered(userId, filter)
      .selectAll("operation")
      .select("account.currency")
      .orderBy("day", "desc")
      .orderBy("time", (order) => order.desc().nullsLast())
      .orderBy("operation.created_at", "desc")
      .orderBy("operation.id", "desc");
    if (limit !== undefined) query = query.limit(limit);
    return (await query.execute()).map(operationOf);
  };

  return {
    list,

    async count(userId: string, filter: OperationFilter = {}): Promise<number> {
      const row = await filtered(userId, filter)
        .select((eb) => eb.fn.countAll<string>().as("count"))
        .executeTakeFirstOrThrow();
      return Number(row.count);
    },

    async get(userId: string, id: string): Promise<Spent | null> {
      const [found] = await list(userId, { ids: [id] });
      return found ?? null;
    },

    async byReceipt(userId: string, key: string): Promise<string | null> {
      const row = await db
        .selectFrom("operation")
        .select("id")
        .where("user_id", "=", userId)
        .where("receipt_key", "=", key)
        .executeTakeFirst();
      return row?.id ?? null;
    },

    async insert(userId: string, fields: OperationFields, id?: string): Promise<string> {
      const row = await db
        .insertInto("operation")
        .values({ ...columnsOf(fields), user_id: userId, ...(id && { id }) })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async insertMany(userId: string, many: readonly OperationFields[]): Promise<void> {
      for (let start = 0; start < many.length; start += BATCH) {
        await db
          .insertInto("operation")
          .values(
            many
              .slice(start, start + BATCH)
              .map((fields) => ({ ...columnsOf(fields), user_id: userId })),
          )
          .execute();
      }
    },

    async update(userId: string, id: string, fields: OperationFields): Promise<void> {
      await db
        .updateTable("operation")
        .set(columnsOf(fields))
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async setCategory(
      userId: string,
      ids: readonly string[],
      categoryId: string | null,
    ): Promise<void> {
      if (ids.length === 0) return;
      await db
        .updateTable("operation")
        .set({ category_id: categoryId })
        .where("user_id", "=", userId)
        .where("id", "in", ids)
        .execute();
    },

    async remove(userId: string, id: string): Promise<void> {
      await db.deleteFrom("operation").where("user_id", "=", userId).where("id", "=", id).execute();
    },

    async removeImported(userId: string, importId: string): Promise<number> {
      const result = await db
        .deleteFrom("operation")
        .where("user_id", "=", userId)
        .where("import_id", "=", importId)
        .executeTakeFirst();
      return Number(result.numDeletedRows);
    },
  };
}
