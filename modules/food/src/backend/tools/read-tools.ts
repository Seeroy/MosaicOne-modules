import { callLine, defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { adviceText } from "../../shared/advice.ts";
import { Barcode, Day } from "../../shared/input.ts";
import { PERIODS } from "../../shared/kinds.ts";
import { MAX_QUERY } from "../../shared/limits.ts";
import { dayOf } from "../actions/day.ts";
import { byBarcode, catalogueOf } from "../actions/products.ts";
import { reportOf } from "../actions/report.ts";
import { mealFacts, productFacts } from "../present.ts";
import type { Services } from "../services.ts";
import { searchOnline } from "../sources/openfood.ts";
import { wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";

const SHOWN = 15;

const Query = z.string().trim().min(2).max(MAX_QUERY);

export function readTools(services: Services): ToolDefinition[] {
  const day = defineTool({
    name: "food.day",
    label: LABELS.day,
    description:
      "One day of the food diary counted by code: meals with their ids, totals, the goal with what a workout of the day added, what is left, water, and for today `advice` on what and when to eat. Read it for 'how much is left', 'what did I eat', 'what should I eat'",
    kind: "read",
    lookup: true,
    input: z.object({ date: Day.optional() }),
    run: async ({ input, ctx }) => {
      const found = await dayOf(services, ctx, input.date);
      const { totals, target } = found;
      return {
        date: found.date,
        today: found.today,
        meals: found.meals.map(mealFacts),
        totals,
        target,
        kcalLeft: target.kcal === null ? null : Math.round(target.kcal - totals.kcal),
        waterMl: found.water,
        training: found.training,
        advice: found.advice.map((item) => adviceText(item, wordsOf(ctx.locale))),
        notCounted: found.missing,
      };
    },
  });

  const summary = defineTool({
    name: "food.summary",
    label: LABELS.summary,
    description:
      "Food over the last week or month counted by code: every day with energy, macros, water and its goal, averages over logged days and how many days were under, within or over",
    kind: "read",
    lookup: true,
    input: z.object({ period: z.enum(PERIODS).default("week") }),
    run: async ({ input, ctx }) => {
      const found = await reportOf(services, ctx, input.period);
      return {
        today: found.today,
        goals: found.goals,
        averages: found.averages,
        days: found.days.filter((item) => item.meals > 0 || item.water > 0),
      };
    },
  });

  const products = defineTool({
    name: "food.products",
    label: LABELS.products,
    description:
      "The owner's own products, recipes and favourites with figures per 100 g and ids, and plain foods built in. Nothing leaves the hub. An empty query lists favourites first",
    kind: "read",
    lookup: true,
    input: z.object({ query: z.string().trim().max(MAX_QUERY).default("") }),
    run: async ({ input, ctx }) => {
      const found = await catalogueOf(services, ctx, input.query);
      return { own: found.own.slice(0, SHOWN).map(productFacts), basicPer100: found.basic };
    },
  });

  const search = defineTool({
    name: "food.search",
    label: LABELS.search,
    summary: ({ input, ctx }) => callLine(LABELS.search, ctx.locale, input.query),
    description:
      "Search packaged products in Open Food Facts (figures per 100 g). The query goes to that service, so pass only the name of the product. Check food.products first",
    kind: "read",
    input: z.object({ query: Query }),
    run: async ({ input, ctx }) => ({
      found: (await searchOnline(services, input.query, ctx.locale)).slice(0, SHOWN),
    }),
  });

  const barcode = defineTool({
    name: "food.barcode",
    label: LABELS.barcode,
    summary: ({ input, ctx }) => callLine(LABELS.barcode, ctx.locale, input.code),
    description:
      "The product with this barcode (the digits under the bars): the owner's own, otherwise Open Food Facts. Figures per 100 g",
    kind: "read",
    input: z.object({ code: Barcode }),
    run: async ({ input, ctx }) => {
      const found = await byBarcode(services, ctx, input.code);
      return { own: found.own && productFacts(found.own), openFoodFacts: found.found };
    },
  });

  return [day, summary, products, search, barcode];
}
