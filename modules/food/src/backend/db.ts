import type { Generated } from "@mosaic/sdk";
import type { ColumnType } from "kysely";
import type { Ingredient, Item } from "../shared/input.ts";
import type {
  ImageType,
  MealKind,
  Origin,
  PhotoStatus,
  ProductKind,
  Source,
} from "../shared/kinds.ts";

/** written as text: the driver would send a JavaScript array as a Postgres one */
type Json<Value> = ColumnType<Value, string | null, string | null>;

export interface FoodDb {
  product: {
    id: Generated<string>;
    user_id: string;
    kind: ProductKind;
    name: string;
    brand: string;
    barcode: string | null;
    kcal: number;
    protein: number | null;
    fat: number | null;
    carbs: number | null;
    portion_grams: number | null;
    cooked_grams: number | null;
    ingredients: Json<Ingredient[] | null>;
    favorite: boolean;
    origin: Origin;
    created_at: Generated<Date>;
    updated_at: Generated<Date>;
  };
  meal: {
    id: Generated<string>;
    user_id: string;
    date: string;
    time: string | null;
    kind: MealKind;
    note: string;
    source: Source;
    created_at: Generated<Date>;
    updated_at: Generated<Date>;
  };
  meal_item: {
    id: Generated<string>;
    meal_id: string;
    position: number;
    product_id: string | null;
    name: string;
    grams: number | null;
    kcal: number;
    protein: number | null;
    fat: number | null;
    carbs: number | null;
    estimated: boolean;
  };
  water: {
    id: Generated<string>;
    user_id: string;
    date: string;
    ml: number;
    created_at: Generated<Date>;
  };
  photo: {
    id: Generated<string>;
    user_id: string;
    status: PhotoStatus;
    date: string;
    time: string | null;
    kind: MealKind;
    hint: string;
    error: string | null;
    items: Json<Item[] | null>;
    created_at: Generated<Date>;
    updated_at: Generated<Date>;
  };
  photo_image: {
    photo_id: string;
    position: number;
    mime: ImageType;
    data: Uint8Array;
  };
}
