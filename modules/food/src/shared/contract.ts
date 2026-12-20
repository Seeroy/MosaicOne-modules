import { z } from "zod";
import { AdviceSchema } from "./advice.ts";
import { ERROR_CODES } from "./errors.ts";
import {
  Barcode,
  Day,
  GoalsSchema,
  Id,
  IngredientSchema,
  ItemSchema,
  MealFieldsSchema,
  ProductFieldsSchema,
  Time,
} from "./input.ts";
import {
  IMAGE_TYPES,
  MEAL_KINDS,
  ORIGINS,
  OUTSIDE,
  PERIODS,
  PHOTO_STATUSES,
  PRODUCT_KINDS,
  SOURCES,
  TRAINING_LEVELS,
  VERDICTS,
} from "./kinds.ts";
import { MAX_IMAGE_BYTES, MAX_IMAGES, MAX_TEXT } from "./limits.ts";

/** What the screens send to the routes of the module and what they get back */

const Nullable = z.number().nullable();

export const TotalsSchema = z.object({
  kcal: z.number(),
  protein: z.number(),
  fat: z.number(),
  carbs: z.number(),
  /** some item says no macros, so their sums are the least that was eaten */
  partial: z.boolean(),
});
export type Totals = z.output<typeof TotalsSchema>;

export const MealItemSchema = ItemSchema.extend({ id: Id });

export const MealSchema = z.object({
  id: Id,
  date: Day,
  time: Time.nullable(),
  kind: z.enum(MEAL_KINDS),
  note: z.string(),
  source: z.enum(SOURCES),
  items: z.array(MealItemSchema),
  totals: TotalsSchema,
});
export type MealView = z.output<typeof MealSchema>;

export const TargetSchema = z.object({
  kcal: Nullable,
  protein: Nullable,
  fat: Nullable,
  carbs: Nullable,
  water: Nullable,
  /** kcal the training of the day added to the goal */
  bonus: z.number(),
});
export type Target = z.output<typeof TargetSchema>;

export const TrainingSchema = z.object({
  level: z.enum(TRAINING_LEVELS),
  planned: z.boolean(),
  plannedStart: Time.nullable(),
});
export type Training = z.output<typeof TrainingSchema>;

export const DaySchema = z.object({
  date: Day,
  today: Day,
  meals: z.array(MealSchema),
  totals: TotalsSchema,
  target: TargetSchema,
  water: z.number(),
  /** null when no package of sport answered */
  training: TrainingSchema.nullable(),
  advice: z.array(AdviceSchema),
  missing: z.array(z.enum(OUTSIDE)),
});
export type DayView = z.output<typeof DaySchema>;

export const OneMealSchema = z.object({ meal: MealSchema.nullable() });

export const PhraseBody = z.object({
  text: z.string().trim().min(1).max(MAX_TEXT),
  date: Day.optional(),
});

export const PhraseSchema = z.object({
  /** null when nothing in the words could be counted */
  meal: MealFieldsSchema.nullable(),
  unknown: z.array(z.string()),
});

export const ProductSchema = z.object({
  id: Id,
  kind: z.enum(PRODUCT_KINDS),
  name: z.string(),
  brand: z.string(),
  barcode: Barcode.nullable(),
  kcal: z.number(),
  protein: Nullable,
  fat: Nullable,
  carbs: Nullable,
  portionGrams: Nullable,
  cookedGrams: Nullable,
  ingredients: z.array(IngredientSchema),
  favorite: z.boolean(),
  origin: z.enum(ORIGINS),
});
export type ProductView = z.output<typeof ProductSchema>;

export const ProductsSchema = z.object({ products: z.array(ProductSchema) });
export const OneProductSchema = z.object({ product: ProductSchema.nullable() });

/** a food that is not in the catalogue of the owner: of the built-in list or of Open Food Facts */
export const FoundSchema = z.object({
  barcode: Barcode.nullable(),
  name: z.string(),
  brand: z.string(),
  kcal: z.number(),
  protein: Nullable,
  fat: Nullable,
  carbs: Nullable,
  portionGrams: Nullable,
});
export type Found = z.output<typeof FoundSchema>;

export const CatalogueSchema = z.object({
  own: z.array(ProductSchema),
  basic: z.array(FoundSchema),
});
export type Catalogue = z.output<typeof CatalogueSchema>;

export const OnlineSchema = z.object({ found: z.array(FoundSchema) });

export const BarcodeSchema = z.object({
  own: ProductSchema.nullable(),
  found: FoundSchema.nullable(),
});

export const GoalsViewSchema = z.object({ goals: GoalsSchema, online: z.boolean() });

export const ReportDaySchema = z.object({
  date: Day,
  meals: z.number(),
  kcal: z.number(),
  protein: z.number(),
  fat: z.number(),
  carbs: z.number(),
  partial: z.boolean(),
  water: z.number(),
  target: Nullable,
  bonus: z.number(),
  verdict: z.enum(VERDICTS).nullable(),
});
export type ReportDay = z.output<typeof ReportDaySchema>;

export const AveragesSchema = z.object({
  /** days with at least one meal; today is left out while it is not over, unless it is the only one */
  days: z.number(),
  kcal: z.number(),
  protein: z.number(),
  fat: z.number(),
  carbs: z.number(),
  water: z.number(),
  under: z.number(),
  within: z.number(),
  over: z.number(),
});
export type Averages = z.output<typeof AveragesSchema>;

export const ReportSchema = z.object({
  period: z.enum(PERIODS),
  today: Day,
  goals: GoalsSchema,
  days: z.array(ReportDaySchema),
  averages: AveragesSchema.nullable(),
});
export type Report = z.output<typeof ReportSchema>;

export const IMAGE_ACCEPT = IMAGE_TYPES.join(",");

export const UploadSchema = z.object({
  images: z
    .array(z.base64().max(Math.ceil(MAX_IMAGE_BYTES / 3) * 4))
    .min(1)
    .max(MAX_IMAGES),
  date: Day.optional(),
  kind: z.enum(MEAL_KINDS).optional(),
  hint: z.string().trim().max(MAX_TEXT).default(""),
});
export type UploadBody = z.input<typeof UploadSchema>;

export const PhotoSchema = z.object({
  id: Id,
  status: z.enum(PHOTO_STATUSES),
  date: Day,
  time: Time.nullable(),
  kind: z.enum(MEAL_KINDS),
  error: z.string().nullable(),
  /** a reading that stopped half way may be started again */
  stale: z.boolean(),
  items: z.array(ItemSchema),
});
export type PhotoView = z.output<typeof PhotoSchema>;

export const PhotosSchema = z.object({ photos: z.array(PhotoSchema) });
export const AcceptSchema = z.object({ id: Id, meal: MealFieldsSchema });

export const SavedSchema = z.object({ id: Id });
export const DoneSchema = z.object({}).loose();

export const ProductBody = z.object({ id: Id.optional(), fields: ProductFieldsSchema });

export const ErrorBodySchema = z.object({ code: z.enum(ERROR_CODES) });
