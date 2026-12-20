import type { Kysely } from "kysely";
import type { FoodDb } from "../db.ts";
import { createMealStore } from "./meal-store.ts";
import { createPhotoStore } from "./photo-store.ts";
import { createProductStore } from "./product-store.ts";
import { createWaterStore } from "./water-store.ts";

export const createStores = (db: Kysely<FoodDb>) => ({
  meals: createMealStore(db),
  products: createProductStore(db),
  water: createWaterStore(db),
  photos: createPhotoStore(db),
});

export type Stores = ReturnType<typeof createStores>;
