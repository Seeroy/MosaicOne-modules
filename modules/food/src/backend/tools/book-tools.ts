import { callLine, defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { ProductSchema } from "../../shared/contract.ts";
import { FoodError } from "../../domain/errors.ts";
import {
  Barcode,
  GoalsPatchSchema,
  GoalsSchema,
  Id,
  IngredientSchema,
  ProductFieldsSchema,
} from "../../shared/input.ts";
import {
  MAX_BRAND,
  MAX_COOKED_GRAMS,
  MAX_ITEMS,
  MAX_KCAL_PER_100,
  MAX_NAME,
  MAX_PORTION_GRAMS,
} from "../../shared/limits.ts";
import { changeGoals, writeGoals } from "../actions/goals.ts";
import { mustProduct, removeProduct, saveProduct } from "../actions/products.ts";
import { productFacts } from "../present.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";

const Per100 = z.number().min(0).max(100).nullable().optional();

// flat on purpose: a union at the top of a schema is refused by some providers
const Save = z.object({
  productId: Id.optional().describe("to change a product, from food.products"),
  name: z.string().trim().min(1).max(MAX_NAME).optional(),
  brand: z.string().trim().max(MAX_BRAND).optional(),
  barcode: Barcode.nullable().optional(),
  portionGrams: z.number().positive().max(MAX_PORTION_GRAMS).nullable().optional(),
  favorite: z.boolean().optional(),
  kcal: z.number().min(0).max(MAX_KCAL_PER_100).optional().describe("per 100 g"),
  protein: Per100.describe("per 100 g"),
  fat: Per100.describe("per 100 g"),
  carbs: Per100.describe("per 100 g"),
  ingredients: z
    .array(IngredientSchema)
    .min(1)
    .max(MAX_ITEMS)
    .optional()
    .describe("makes it a recipe of the owner: grams of each and its figures per 100 g"),
  cookedGrams: z.number().positive().max(MAX_COOKED_GRAMS).nullable().optional(),
});

const Remove = z.object({ productId: Id });
const Kept = z.object({ id: Id, before: ProductSchema.nullable() });
const Goaled = z.object({ before: GoalsSchema });

export function bookTools(services: Services): ToolDefinition[] {
  const save = defineTool({
    name: "food.save_product",
    label: LABELS.saveProduct,
    summary: ({ input, ctx }) => callLine(LABELS.saveProduct, ctx.locale, input.name),
    description:
      "Add or change a product or a recipe in the owner's catalogue, or mark it favourite (productId and favorite). A new food needs name and kcal per 100 g, a recipe name and ingredients. Can be undone",
    kind: "write",
    reversible: true,
    input: Save,
    run: async ({ input, ctx }) => {
      const { productId, ...told } = input;
      const old = productId ? await mustProduct(services, ctx.userId, productId) : null;
      const named = Object.fromEntries(
        Object.entries(told).filter(([, value]) => value !== undefined),
      );
      const recipe = told.ingredients !== undefined || old?.kind === "recipe";
      const fields = ProductFieldsSchema.safeParse({
        ...old,
        ...named,
        kind: recipe ? "recipe" : "food",
      });
      if (!fields.success) {
        throw new FoodError("FOOD_INVALID", "a new product needs a name and kcal per 100 g");
      }
      const { before, product } = await saveProduct(services, ctx.userId, fields.data, productId);
      await services.memory.keep(ctx.userId, "food.save_product", input, {
        id: product.id,
        before,
      });
      return productFacts(product);
    },
    undo: async ({ input, ctx }) => {
      const kept = await services.memory.take(ctx.userId, "food.save_product", input, Kept);
      if (!kept) return;
      if (kept.before === null) {
        await removeProduct(services, ctx.userId, kept.id);
        return;
      }
      await saveProduct(services, ctx.userId, ProductFieldsSchema.parse(kept.before), kept.id);
    },
  });

  const goals = defineTool({
    name: "food.set_goals",
    label: LABELS.goals,
    description:
      "Set the daily goals the owner names: kcal, protein, fat, carbs in grams, water in ml, trainingBonus (kcal added on a day with a workout). null drops a goal. Never invent numbers the owner did not give or ask to be counted. Can be undone",
    kind: "write",
    reversible: true,
    input: GoalsPatchSchema,
    run: async ({ input, ctx }) => {
      const { before, goals: now } = await changeGoals(services, ctx.userId, input);
      await services.memory.keep(ctx.userId, "food.set_goals", input, { before });
      return { goals: now };
    },
    undo: async ({ input, ctx }) => {
      const kept = await services.memory.take(ctx.userId, "food.set_goals", input, Goaled);
      if (kept) await writeGoals(services, ctx.userId, kept.before);
    },
  });

  const remove = defineTool({
    name: "food.remove_product",
    label: LABELS.removeProduct,
    summary: async ({ input, ctx }) => {
      const product = await mustProduct(services, ctx.userId, input.productId);
      return callLine(LABELS.removeProduct, ctx.locale, product.name);
    },
    description:
      "Remove a product or recipe from the catalogue; meals already written keep their figures. Cannot be undone",
    kind: "destructive",
    input: Remove,
    preview: async ({ input, ctx }) => {
      const product = await mustProduct(services, ctx.userId, input.productId);
      const t = wordsOf(ctx.locale);
      return {
        kind: "properties",
        rows: [
          { label: t("preview.product"), value: product.name },
          { label: t("preview.per100"), value: t("unit.kcalOf", { n: product.kcal }) },
        ],
      };
    },
    run: async ({ input, ctx }) => {
      await removeProduct(services, ctx.userId, input.productId);
      return { removed: true };
    },
  });

  return [save, goals, remove];
}
