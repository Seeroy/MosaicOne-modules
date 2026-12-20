import { likePattern, uuidsOf } from "@mosaic/sdk";
import type { Kysely, Selectable } from "kysely";
import { totalsOf } from "../../domain/nutrition.ts";
import type { MealView } from "../../shared/contract.ts";
import type { Range } from "../../shared/days.ts";
import type { MealFields } from "../../shared/input.ts";
import type { Source } from "../../shared/kinds.ts";
import type { FoodDb } from "../db.ts";

type MealRow = Selectable<FoodDb["meal"]>;
type ItemRow = Selectable<FoodDb["meal_item"]>;

function mealOf(row: MealRow, rows: readonly ItemRow[]): MealView {
  const items = rows
    .filter((item) => item.meal_id === row.id)
    .map((item) => ({
      id: item.id,
      name: item.name,
      grams: item.grams,
      kcal: item.kcal,
      protein: item.protein,
      fat: item.fat,
      carbs: item.carbs,
      productId: item.product_id,
      estimated: item.estimated,
    }));
  return {
    id: row.id,
    date: row.date,
    time: row.time,
    kind: row.kind,
    note: row.note,
    source: row.source,
    items,
    totals: totalsOf(items),
  };
}

const columnsOf = (fields: MealFields) => ({
  date: fields.date,
  time: fields.time,
  kind: fields.kind,
  note: fields.note,
});

export function createMealStore(db: Kysely<FoodDb>) {
  const owned = (userId: string) => db.selectFrom("meal").selectAll().where("user_id", "=", userId);

  const withItems = async (rows: readonly MealRow[]): Promise<MealView[]> => {
    if (rows.length === 0) return [];
    const items = await db
      .selectFrom("meal_item")
      .selectAll()
      .where(
        "meal_id",
        "in",
        rows.map((row) => row.id),
      )
      .orderBy("position")
      .execute();
    return rows.map((row) => mealOf(row, items));
  };

  const writeItems = async (userId: string, mealId: string, fields: MealFields): Promise<void> => {
    // a product removed meanwhile leaves the item with its figures and no link
    const wanted = fields.items.flatMap((item) => item.productId ?? []);
    const known =
      wanted.length === 0
        ? new Set<string>()
        : new Set(
            (
              await db
                .selectFrom("product")
                .select("id")
                .where("user_id", "=", userId)
                .where("id", "in", wanted)
                .execute()
            ).map((row) => row.id),
          );
    await db
      .insertInto("meal_item")
      .values(
        fields.items.map((item, position) => ({
          meal_id: mealId,
          position,
          product_id: item.productId && known.has(item.productId) ? item.productId : null,
          name: item.name,
          grams: item.grams,
          kcal: item.kcal,
          protein: item.protein,
          fat: item.fat,
          carbs: item.carbs,
          estimated: item.estimated,
        })),
      )
      .execute();
  };

  return {
    /** earliest first, a meal without a time after those with one */
    async list(userId: string, { from, to }: Range): Promise<MealView[]> {
      const rows = await owned(userId)
        .where("date", ">=", from)
        .where("date", "<", to)
        .orderBy("date")
        .orderBy("time", (order) => order.asc().nullsLast())
        .orderBy("created_at")
        .execute();
      return withItems(rows);
    },

    async byIds(userId: string, ids: readonly string[]): Promise<MealView[]> {
      const asked = uuidsOf(ids);
      if (asked.length === 0) return [];
      return withItems(await owned(userId).where("id", "in", asked).execute());
    },

    async get(userId: string, id: string): Promise<MealView | null> {
      return (await this.byIds(userId, [id]))[0] ?? null;
    },

    async byItem(userId: string, itemId: string): Promise<MealView | null> {
      if (uuidsOf([itemId]).length === 0) return null;
      const row = await owned(userId)
        .where("id", "in", db.selectFrom("meal_item").select("meal_id").where("id", "=", itemId))
        .executeTakeFirst();
      return row ? ((await withItems([row]))[0] ?? null) : null;
    },

    /** meals with an item or a note that holds the words, the newest first */
    async find(userId: string, words: string, limit: number): Promise<MealView[]> {
      let query = owned(userId);
      if (words.trim() !== "") {
        const pattern = likePattern(words.trim());
        query = query.where((eb) =>
          eb.or([
            eb("note", "ilike", pattern),
            eb(
              "id",
              "in",
              eb.selectFrom("meal_item").select("meal_id").where("name", "ilike", pattern),
            ),
          ]),
        );
      }
      const rows = await query.orderBy("date", "desc").orderBy("created_at", "desc").limit(limit);
      return withItems(await rows.execute());
    },

    async lastDate(userId: string): Promise<string | null> {
      const row = await owned(userId).orderBy("date", "desc").limit(1).executeTakeFirst();
      return row?.date ?? null;
    },

    /** how often each product was eaten since a day */
    async usage(userId: string, since: string): Promise<Map<string, number>> {
      const rows = await db
        .selectFrom("meal_item")
        .innerJoin("meal", "meal.id", "meal_item.meal_id")
        .select(["meal_item.product_id as id", (eb) => eb.fn.countAll().as("times")])
        .where("meal.user_id", "=", userId)
        .where("meal.date", ">=", since)
        .where("meal_item.product_id", "is not", null)
        .groupBy("meal_item.product_id")
        .execute();
      return new Map(rows.flatMap((row) => (row.id ? [[row.id, Number(row.times)]] : [])));
    },

    /** `id` brings a removed meal back under its old address */
    async add(
      userId: string,
      fields: MealFields,
      source: Source,
      options: { now: Date; id?: string },
    ): Promise<string> {
      const row = await db
        .insertInto("meal")
        .values({
          ...(options.id && { id: options.id }),
          user_id: userId,
          source,
          ...columnsOf(fields),
          created_at: options.now,
          updated_at: options.now,
        })
        .returning("id")
        .executeTakeFirstOrThrow();
      await writeItems(userId, row.id, fields);
      return row.id;
    },

    async replace(userId: string, id: string, fields: MealFields, now: Date): Promise<boolean> {
      const result = await db
        .updateTable("meal")
        .set({ ...columnsOf(fields), updated_at: now })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      if (result.numUpdatedRows === 0n) return false;
      await db.deleteFrom("meal_item").where("meal_id", "=", id).execute();
      await writeItems(userId, id, fields);
      return true;
    },

    async remove(userId: string, id: string): Promise<boolean> {
      if (uuidsOf([id]).length === 0) return false;
      const result = await db
        .deleteFrom("meal")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
