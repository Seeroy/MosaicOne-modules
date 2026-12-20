import { likePattern, uuidsOf } from "@mosaic/sdk";
import type { Kysely, Selectable } from "kysely";
import { z } from "zod";
import { cookedOf } from "../../domain/recipe.ts";
import type { ProductView } from "../../shared/contract.ts";
import { IngredientSchema, type ProductFields } from "../../shared/input.ts";
import type { FoodDb } from "../db.ts";

type Row = Selectable<FoodDb["product"]>;

const productOf = (row: Row): ProductView => ({
  id: row.id,
  kind: row.kind,
  name: row.name,
  brand: row.brand,
  barcode: row.barcode,
  kcal: row.kcal,
  protein: row.protein,
  fat: row.fat,
  carbs: row.carbs,
  portionGrams: row.portion_grams,
  cookedGrams: row.cooked_grams,
  ingredients: z
    .array(IngredientSchema)
    .catch([])
    .parse(row.ingredients ?? []),
  favorite: row.favorite,
  origin: row.origin,
});

/** the figures of a recipe are counted from its ingredients, those of a food are told */
function columnsOf(fields: ProductFields) {
  const common = {
    kind: fields.kind,
    name: fields.name,
    brand: fields.brand,
    barcode: fields.barcode,
    portion_grams: fields.portionGrams,
    favorite: fields.favorite,
  };
  if (fields.kind === "food") {
    const { kcal, protein, fat, carbs, origin } = fields;
    return { ...common, kcal, protein, fat, carbs, origin, cooked_grams: null, ingredients: null };
  }
  const { kcal, protein, fat, carbs } = cookedOf(fields.ingredients, fields.cookedGrams);
  return {
    ...common,
    kcal,
    protein,
    fat,
    carbs,
    origin: "own" as const,
    cooked_grams: fields.cookedGrams,
    ingredients: JSON.stringify(fields.ingredients),
  };
}

export interface ProductFilter {
  words?: string | undefined;
  favorite?: boolean | undefined;
  kind?: ProductView["kind"] | undefined;
  limit: number;
}

export function createProductStore(db: Kysely<FoodDb>) {
  const owned = (userId: string) =>
    db.selectFrom("product").selectAll().where("user_id", "=", userId);

  return {
    /** favourites first, then by name */
    async list(userId: string, filter: ProductFilter): Promise<ProductView[]> {
      let query = owned(userId);
      for (const word of (filter.words ?? "").split(/\s+/).filter(Boolean)) {
        const pattern = likePattern(word);
        query = query.where((eb) =>
          eb.or([eb("name", "ilike", pattern), eb("brand", "ilike", pattern)]),
        );
      }
      if (filter.favorite) query = query.where("favorite", "=", true);
      if (filter.kind) query = query.where("kind", "=", filter.kind);
      const rows = await query
        .orderBy("favorite", "desc")
        .orderBy((eb) => eb.fn<string>("lower", ["name"]))
        .limit(filter.limit)
        .execute();
      return rows.map(productOf);
    },

    async byIds(userId: string, ids: readonly string[]): Promise<ProductView[]> {
      const asked = uuidsOf(ids);
      if (asked.length === 0) return [];
      return (await owned(userId).where("id", "in", asked).execute()).map(productOf);
    },

    async get(userId: string, id: string): Promise<ProductView | null> {
      return (await this.byIds(userId, [id]))[0] ?? null;
    },

    async byBarcode(userId: string, barcode: string): Promise<ProductView | null> {
      const row = await owned(userId).where("barcode", "=", barcode).executeTakeFirst();
      return row ? productOf(row) : null;
    },

    async add(userId: string, fields: ProductFields, now: Date, id?: string): Promise<string> {
      const row = await db
        .insertInto("product")
        .values({
          ...(id && { id }),
          user_id: userId,
          ...columnsOf(fields),
          created_at: now,
          updated_at: now,
        })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async replace(userId: string, id: string, fields: ProductFields, now: Date): Promise<boolean> {
      const result = await db
        .updateTable("product")
        .set({ ...columnsOf(fields), updated_at: now })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numUpdatedRows > 0n;
    },

    async setFavorite(userId: string, id: string, favorite: boolean, now: Date): Promise<boolean> {
      if (uuidsOf([id]).length === 0) return false;
      const result = await db
        .updateTable("product")
        .set({ favorite, updated_at: now })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numUpdatedRows > 0n;
    },

    async remove(userId: string, id: string): Promise<boolean> {
      if (uuidsOf([id]).length === 0) return false;
      const result = await db
        .deleteFrom("product")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
