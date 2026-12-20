import {
  callLine,
  defineTool,
  todayIn,
  type ToolDefinition,
  type ToolRunContext,
} from "@mosaic/sdk";
import { z } from "zod";
import { totalsOf } from "../../domain/nutrition.ts";
import { parsePhrase } from "../../domain/phrase.ts";
import { MealSchema } from "../../shared/contract.ts";
import { FoodError } from "../../domain/errors.ts";
import { Day, Id, SaidItemSchema, Time, Water } from "../../shared/input.ts";
import { MEAL_KINDS } from "../../shared/kinds.ts";
import {
  MAX_GRAMS,
  MAX_ITEM_KCAL,
  MAX_ITEMS,
  MAX_NAME,
  MAX_NOTE,
  MAX_TEXT,
} from "../../shared/limits.ts";
import { dayOf } from "../actions/day.ts";
import {
  changeItem,
  fieldsOf,
  mustMeal,
  removeMeal,
  repeatMeals,
  restoreMeal,
  type Said,
  saveMeal,
  takeBackMeals,
} from "../actions/meals.ts";
import { addWater } from "../actions/water.ts";
import { offerMeal } from "../meal-entity.ts";
import { itemsLine, kcalLine, mealFacts, mealName } from "../present.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";

const Place = {
  date: Day.optional().describe("YYYY-MM-DD, today when left out"),
  time: Time.optional().describe("HH:mm, only when the owner told it"),
  kind: z.enum(MEAL_KINDS).optional().describe("which meal, guessed from the time when left out"),
  note: z.string().trim().max(MAX_NOTE).optional(),
} as const;

const Log = z.object({
  ...Place,
  items: z.array(SaidItemSchema).max(MAX_ITEMS).optional(),
  text: z
    .string()
    .trim()
    .max(MAX_TEXT)
    .optional()
    .describe("instead of items: a line as the owner said it, such as 'овсянка 60 г и банан'"),
});

const Propose = z.object({ ...Place, items: z.array(SaidItemSchema).min(1).max(MAX_ITEMS) });

const EditItem = z.object({
  itemId: Id.describe("from food.day"),
  grams: z.number().positive().max(MAX_GRAMS).optional().describe("the figures are rescaled"),
  name: z.string().trim().min(1).max(MAX_NAME).optional(),
  kcal: z.number().min(0).max(MAX_ITEM_KCAL).optional(),
  protein: z.number().min(0).max(MAX_GRAMS).optional(),
  fat: z.number().min(0).max(MAX_GRAMS).optional(),
  carbs: z.number().min(0).max(MAX_GRAMS).optional(),
});

const Repeat = z.object({
  from: Day.describe("the day to take the meal from"),
  kind: z.enum(MEAL_KINDS),
  date: Day.optional().describe("the day to write it on, today when left out"),
});

const Drink = z.object({ ml: Water, date: Day.optional() });
const Remove = z.object({ mealId: Id.describe("from food.day") });

const Made = z.object({ ids: z.array(Id) });
const Drunk = z.object({ id: Id });
const Before = z.object({ meal: MealSchema });

export function mealTools(services: Services): ToolDefinition[] {
  /** what a call says, from its items or from its line of words */
  const saidIn = (input: z.output<typeof Log>, ctx: ToolRunContext): Said => {
    const { text, items, ...place } = input;
    if (items && items.length > 0) return { ...place, items };
    if (!text) throw new FoodError("FOOD_INVALID", "pass items or text");
    const phrase = parsePhrase(text, todayIn(ctx.timeZone, services.now()));
    if (phrase.unread.length > 0 || phrase.items.length === 0) {
      throw new FoodError(
        "FOOD_UNKNOWN_ITEM",
        `pass items instead of: ${phrase.unread.join(", ")}`,
      );
    }
    return {
      date: place.date ?? phrase.date,
      time: place.time ?? phrase.time,
      kind: place.kind ?? phrase.kind,
      note: place.note,
      items: phrase.items,
    };
  };
  const leftToday = async (ctx: ToolRunContext, date: string) => {
    const found = await dayOf(services, ctx, date);
    return {
      dayKcal: found.totals.kcal,
      kcalLeft:
        found.target.kcal === null ? null : Math.round(found.target.kcal - found.totals.kcal),
    };
  };

  const log = defineTool({
    name: "food.log",
    label: LABELS.log,
    summary: ({ input, ctx }) =>
      callLine(
        LABELS.log,
        ctx.locale,
        input.items?.map((item) => item.name).join(", ") ?? input.text,
      ),
    description:
      "Write down what the owner says they ate or drank. One item per food with grams or count. Own products and plain foods are counted by code from the name alone; for anything else pass kcal, protein, fat, carbs of the portion with estimated: true. For a photo of food use food.propose_meal. Can be undone",
    kind: "write",
    reversible: true,
    input: Log,
    run: async ({ input, ctx }) => {
      const fields = await fieldsOf(services, ctx, saidIn(input, ctx));
      const meal = await saveMeal(services, ctx, fields, "chat");
      await services.memory.keep(ctx.userId, "food.log", input, { ids: [meal.id] });
      return { ...mealFacts(meal), ...(await leftToday(ctx, meal.date)) };
    },
    undo: async ({ input, ctx }) => {
      const kept = await services.memory.take(ctx.userId, "food.log", input, Made);
      if (kept) await takeBackMeals(services, ctx.userId, kept.ids);
    },
  });

  const propose = defineTool({
    name: "food.propose_meal",
    label: LABELS.propose,
    summary: ({ input, ctx }) =>
      callLine(LABELS.propose, ctx.locale, input.items.map((item) => item.name).join(", ")),
    description:
      "Use when the owner sends a photo of a plate, a drink or a menu: name each food with your estimate of grams and kcal, protein, fat, carbs of that portion, estimated: true. Writes nothing: a draft card waits for the owner. Call again with corrected items when they disagree",
    // only a draft is made, the decision to write stays with the card
    kind: "read",
    input: Propose,
    run: async ({ input, ctx }) => {
      const fields = await fieldsOf(services, ctx, input);
      await offerMeal(services, ctx.userId, fields);
      return {
        draft: wordsOf(ctx.locale)("draft.waiting"),
        date: fields.date,
        kind: fields.kind,
        items: fields.items.map(({ productId: _link, ...item }) => item),
        totals: totalsOf(fields.items),
      };
    },
  });

  const repeat = defineTool({
    name: "food.repeat",
    label: LABELS.repeat,
    description:
      "Write again a meal of another day, as in 'the same breakfast as yesterday'. Can be undone",
    kind: "write",
    reversible: true,
    input: Repeat,
    run: async ({ input, ctx }) => {
      const meals = await repeatMeals(services, ctx, input, "chat");
      await services.memory.keep(ctx.userId, "food.repeat", input, {
        ids: meals.map((meal) => meal.id),
      });
      return { written: meals.map(mealFacts) };
    },
    undo: async ({ input, ctx }) => {
      const kept = await services.memory.take(ctx.userId, "food.repeat", input, Made);
      if (kept) await takeBackMeals(services, ctx.userId, kept.ids);
    },
  });

  const editItem = defineTool({
    name: "food.edit_item",
    label: LABELS.editItem,
    description:
      "Correct one item already in the diary: another weight (the figures follow), name or figures. Can be undone",
    kind: "write",
    reversible: true,
    input: EditItem,
    run: async ({ input, ctx }) => {
      const { before, meal } = await changeItem(services, ctx, input);
      await services.memory.keep(ctx.userId, "food.edit_item", input, { meal: before });
      return mealFacts(meal);
    },
    undo: async ({ input, ctx }) => {
      const kept = await services.memory.take(ctx.userId, "food.edit_item", input, Before);
      if (kept) await restoreMeal(services, ctx.userId, kept.meal);
    },
  });

  const water = defineTool({
    name: "food.water",
    label: LABELS.water,
    summary: ({ input, ctx }) =>
      callLine(LABELS.water, ctx.locale, wordsOf(ctx.locale)("unit.mlOf", { n: input.ml })),
    description: "Write down water the owner drank, in millilitres; a glass is 250. Can be undone",
    kind: "write",
    reversible: true,
    input: Drink,
    run: async ({ input, ctx }) => {
      const added = await addWater(services, ctx, input.ml, input.date);
      await services.memory.keep(ctx.userId, "food.water", input, { id: added.id });
      return { date: added.date, totalMl: added.total };
    },
    undo: async ({ input, ctx }) => {
      const kept = await services.memory.take(ctx.userId, "food.water", input, Drunk);
      if (!kept) return;
      await services.water.remove(ctx.userId, kept.id);
      await services.changed(ctx.userId);
    },
  });

  const remove = defineTool({
    name: "food.remove_meal",
    label: LABELS.removeMeal,
    summary: async ({ input, ctx }) => {
      const meal = await mustMeal(services, ctx.userId, input.mealId);
      return callLine(LABELS.removeMeal, ctx.locale, mealName(meal, ctx.locale));
    },
    description: "Remove a whole meal from the diary. Cannot be undone",
    kind: "destructive",
    input: Remove,
    preview: async ({ input, ctx }) => {
      const meal = await mustMeal(services, ctx.userId, input.mealId);
      const t = wordsOf(ctx.locale);
      return {
        kind: "properties",
        rows: [
          { label: t("preview.meal"), value: mealName(meal, ctx.locale) },
          { label: t("preview.items"), value: itemsLine(meal, ctx.locale) },
          { label: t("preview.energy"), value: kcalLine(meal.totals.kcal, ctx.locale) },
        ],
      };
    },
    run: async ({ input, ctx }) => {
      await removeMeal(services, ctx.userId, input.mealId);
      return { removed: true };
    },
  });

  return [log, propose, repeat, editItem, water, remove];
}
