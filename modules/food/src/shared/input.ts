import { z } from "zod";
import { TIME } from "./clock.ts";
import { isDay } from "./days.ts";
import { MEAL_KINDS } from "./kinds.ts";
import {
  MAX_BRAND,
  MAX_COOKED_GRAMS,
  MAX_GOAL_KCAL,
  MAX_GOAL_MACRO,
  MAX_GOAL_WATER,
  MAX_GRAMS,
  MAX_ITEM_KCAL,
  MAX_ITEMS,
  MAX_KCAL_PER_100,
  MAX_NAME,
  MAX_NOTE,
  MAX_PORTION_GRAMS,
  MAX_TRAINING_BONUS,
  MAX_WATER_ML,
  MIN_GOAL_KCAL,
} from "./limits.ts";

export const Day = z.string().refine(isDay, "a real day as YYYY-MM-DD");
export const Time = z.string().regex(TIME, "HH:mm on a 24 hour clock");
export const Id = z.guid();
export const Barcode = z.string().regex(/^\d{8,14}$/, "8 to 14 digits");

const Name = z.string().trim().min(1).max(MAX_NAME);
const Grams = z.number().positive().max(MAX_GRAMS);
const Kcal = z.number().min(0).max(MAX_ITEM_KCAL);
const Macro = z.number().min(0).max(MAX_GRAMS);

/** one thing eaten with the figures of its own portion */
export const ItemSchema = z.object({
  name: Name,
  grams: Grams.nullable().default(null),
  kcal: Kcal,
  protein: Macro.nullable().default(null),
  fat: Macro.nullable().default(null),
  carbs: Macro.nullable().default(null),
  productId: Id.nullable().default(null),
  estimated: z.boolean().default(false),
});
export type Item = z.output<typeof ItemSchema>;

export const MealFieldsSchema = z.object({
  date: Day.describe("YYYY-MM-DD, the day it was eaten"),
  time: Time.nullable().default(null).describe("HH:mm, only when known"),
  kind: z.enum(MEAL_KINDS),
  note: z.string().trim().max(MAX_NOTE).default(""),
  items: z.array(ItemSchema).min(1).max(MAX_ITEMS),
});
export type MealFields = z.output<typeof MealFieldsSchema>;

/** one thing as the owner or the model names it: what is left out is looked up by the name */
export const SaidItemSchema = z.object({
  name: Name.describe("the food in the owner's words"),
  grams: Grams.optional().describe("weight of the portion, millilitres of a drink count as grams"),
  count: z.number().positive().max(100).optional().describe("pieces, such as 2 eggs"),
  productId: Id.optional().describe("a product of the owner, from food.products"),
  kcal: Kcal.optional().describe(
    "for the whole portion; leave out when the owner's catalogue has it",
  ),
  protein: Macro.optional().describe("grams for the whole portion"),
  fat: Macro.optional().describe("grams for the whole portion"),
  carbs: Macro.optional().describe("grams for the whole portion"),
  estimated: z.boolean().optional().describe("true when the figures are a guess, not a label"),
});
export type SaidItem = z.output<typeof SaidItemSchema>;

const Per100 = {
  kcal: z.number().min(0).max(MAX_KCAL_PER_100),
  protein: z.number().min(0).max(100).nullable().default(null),
  fat: z.number().min(0).max(100).nullable().default(null),
  carbs: z.number().min(0).max(100).nullable().default(null),
} as const;

export const IngredientSchema = z.object({ name: Name, grams: Grams, ...Per100 });
export type Ingredient = z.output<typeof IngredientSchema>;

const Common = {
  name: Name,
  brand: z.string().trim().max(MAX_BRAND).default(""),
  barcode: Barcode.nullable().default(null),
  portionGrams: z.number().positive().max(MAX_PORTION_GRAMS).nullable().default(null),
  favorite: z.boolean().default(false),
} as const;

export const FoodProductSchema = z.object({
  kind: z.literal("food"),
  ...Common,
  ...Per100,
  origin: z.enum(["own", "openfoodfacts"]).default("own"),
});

export const RecipeSchema = z.object({
  kind: z.literal("recipe"),
  ...Common,
  ingredients: z.array(IngredientSchema).min(1).max(MAX_ITEMS),
  cookedGrams: z
    .number()
    .positive()
    .max(MAX_COOKED_GRAMS)
    .nullable()
    .default(null)
    .describe("weight of the ready dish, the sum of the ingredients when left out"),
});

export const ProductFieldsSchema = z.discriminatedUnion("kind", [FoodProductSchema, RecipeSchema]);
export type ProductFields = z.output<typeof ProductFieldsSchema>;

const goal = (max: number) => z.number().int().positive().max(max).nullable();

export const GoalsSchema = z.object({
  kcal: z.number().int().min(MIN_GOAL_KCAL).max(MAX_GOAL_KCAL).nullable().default(null),
  protein: goal(MAX_GOAL_MACRO).default(null),
  fat: goal(MAX_GOAL_MACRO).default(null),
  carbs: goal(MAX_GOAL_MACRO).default(null),
  water: goal(MAX_GOAL_WATER).default(null),
  /** added on a day with a moderate workout, half of it for a light one, half as much again for a hard one */
  trainingBonus: z.number().int().min(0).max(MAX_TRAINING_BONUS).default(0),
});
export type Goals = z.output<typeof GoalsSchema>;

export const GoalsPatchSchema = z.object({
  kcal: GoalsSchema.shape.kcal.unwrap().optional(),
  protein: GoalsSchema.shape.protein.unwrap().optional(),
  fat: GoalsSchema.shape.fat.unwrap().optional(),
  carbs: GoalsSchema.shape.carbs.unwrap().optional(),
  water: GoalsSchema.shape.water.unwrap().optional(),
  trainingBonus: GoalsSchema.shape.trainingBonus.unwrap().optional(),
});

export const Water = z.number().int().min(1).max(MAX_WATER_ML);
