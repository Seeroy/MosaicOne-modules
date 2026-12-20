import { defineEntity, defineView, type ModuleDraftInfo, type UiNode } from "@mosaic/sdk";
import { z } from "zod";
import { totalsOf } from "../domain/nutrition.ts";
import { lastDays } from "../shared/days.ts";
import { type MealFields, MealFieldsSchema } from "../shared/input.ts";
import { writeMeal } from "./actions/meals.ts";
import type { FoodDb } from "./db.ts";
import { kcalLine, macroLine, mealName } from "./present.ts";
import { MEAL_SAVED, type Services } from "./services.ts";
import { createStores } from "./stores/index.ts";
import { wordsOf } from "./words.ts";

const NAME = "meal";
const CARD = "food.meal-card";

/** one draft waits per meal of a day, a corrected one takes the place of the old */
export async function offerMeal(
  services: Services,
  userId: string,
  fields: MealFields,
): Promise<ModuleDraftInfo> {
  const key = `draft:${fields.date}:${fields.kind}`;
  const old = await services.ctx.kv.get(userId, key);
  if (typeof old === "string") await services.ctx.drafts.discard(userId, old);
  const draft = await services.ctx.drafts.create({
    userId,
    entity: NAME,
    payload: z.record(z.string(), z.json()).parse(JSON.parse(JSON.stringify(fields))),
  });
  await services.ctx.kv.set(userId, key, draft.id);
  return draft;
}

export const mealEntity = (services: Services) =>
  defineEntity<typeof MealFieldsSchema, FoodDb>({
    name: NAME,
    title: { ru: "Приём пищи", en: "A meal" },
    schema: MealFieldsSchema,
    card: CARD,
    events: { created: MEAL_SAVED },
    evaluate: async (ctx, fields) => {
      const same = await services.meals.list(ctx.userId, lastDays(fields.date, 1));
      const twin = same.find((meal) => meal.kind === fields.kind);
      return twin ? { note: wordsOf(ctx.locale)("draft.alreadyWritten") } : {};
    },
    commit: async (ctx, fields, tx) => {
      const meal = await writeMeal(services, createStores(tx), ctx, fields, "chat");
      return { id: meal.id };
    },
  });

export const mealCard = () =>
  defineView({
    id: CARD,
    title: { ru: "Приём пищи", en: "A meal" },
    params: MealFieldsSchema,
    load: async ({ params, ctx }) => ({ fields: params, locale: ctx.locale }),
    render: ({ fields, locale }, t): UiNode => {
      const totals = totalsOf(fields.items);
      return {
        type: "card",
        title: mealName(fields, locale),
        sub: [fields.time, kcalLine(totals.kcal, locale), macroLine(totals, locale)]
          .filter(Boolean)
          .join(", "),
        children: [
          {
            type: "list",
            items: fields.items.map((item) => ({
              type: "row",
              title: item.name,
              note: [
                item.grams === null ? null : t("unit.gramsOf", { n: item.grams }),
                macroLine(totalsOf([item]), locale),
                item.estimated ? t("item.estimate") : null,
              ]
                .filter(Boolean)
                .join(", "),
              meta: kcalLine(item.kcal, locale),
            })),
          },
          ...(fields.note ? [{ type: "text", text: fields.note }] : []),
        ],
      };
    },
  });
