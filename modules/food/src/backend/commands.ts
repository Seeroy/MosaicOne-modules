import { type CommandDefinition, type OwnerContext, todayIn } from "@mosaic/sdk";
import { validBarcode } from "../domain/barcode.ts";
import { parsePhrase } from "../domain/phrase.ts";
import { adviceText } from "../shared/advice.ts";
import { FoodError } from "../domain/errors.ts";
import { Water } from "../shared/input.ts";
import { MAX_TEXT, WATER_STEP_ML } from "../shared/limits.ts";
import { dayOf } from "./actions/day.ts";
import { fieldsOf } from "./actions/meals.ts";
import { byBarcode } from "./actions/products.ts";
import { eatenLine, itemsLine, kcalLine, macroLine } from "./present.ts";
import type { Services } from "./services.ts";
import { wordsOf } from "./words.ts";

async function todayReply(services: Services, who: OwnerContext): Promise<string> {
  const t = wordsOf(who.locale);
  const day = await dayOf(services, who);
  return [
    eatenLine(day, who.locale),
    macroLine(day.totals, who.locale),
    ...(day.water > 0 || day.target.water !== null ? [t("brief.water", { ml: day.water })] : []),
    ...day.meals.map((meal) => `${t(`meal.${meal.kind}`)}: ${itemsLine(meal, who.locale)}`),
    ...day.advice.map((item) => adviceText(item, t)),
  ].join("\n");
}

/** The bot commands `/food_log`, `/food_today`, `/food_water` and `/food_code`, all without a model */
export function foodCommands(services: Services): CommandDefinition[] {
  return [
    {
      name: "log",
      description: {
        ru: "Записать еду: /food_log овсянка 60 г и банан",
        en: "Log food: /food_log rolled oats 60 g and a banana",
      },
      run: async ({ args, ctx }) => {
        const t = wordsOf(ctx.locale);
        const text = args.slice(0, MAX_TEXT);
        const phrase = parsePhrase(text, todayIn(ctx.timeZone, services.now()));
        // a line half understood is not written, so nothing is silently lost
        if (phrase.items.length === 0) return { reply: t("command.logHint") };
        try {
          if (phrase.unread.length > 0) {
            throw new FoodError("FOOD_UNKNOWN_ITEM");
          }
          await fieldsOf(services, ctx, phrase);
        } catch (error: unknown) {
          if (!(error instanceof FoodError)) throw error;
          return { reply: `${t(`errors.${error.code}.title`)}. ${t("command.logHint")}` };
        }
        return { tool: "food.log", input: { text } };
      },
    },
    {
      name: "today",
      description: { ru: "Что съедено и сколько осталось", en: "What is eaten and what is left" },
      run: async ({ ctx }) => ({ reply: await todayReply(services, ctx) }),
    },
    {
      name: "water",
      description: { ru: "Записать воду: /food_water 300", en: "Log water: /food_water 300" },
      run: async ({ args, ctx }) => {
        const ml = Water.safeParse(args === "" ? WATER_STEP_ML : Number(args));
        if (!ml.success) return { reply: wordsOf(ctx.locale)("command.waterHint") };
        return { tool: "food.water", input: { ml: ml.data } };
      },
    },
    {
      name: "code",
      description: {
        ru: "Продукт по цифрам штрихкода: /food_code 4600000000008",
        en: "A product by the digits of its barcode: /food_code 4600000000008",
      },
      run: async ({ args, ctx }) => {
        const t = wordsOf(ctx.locale);
        const code = args.replace(/\s/g, "");
        if (!validBarcode(code)) return { reply: t("command.codeHint") };
        try {
          const found = await byBarcode(services, ctx, code);
          const product = found.own ?? found.found;
          if (!product) return { reply: t("command.codeUnknown") };
          const figures = macroLine(
            { protein: product.protein ?? 0, fat: product.fat ?? 0, carbs: product.carbs ?? 0 },
            ctx.locale,
          );
          return {
            reply: [
              [product.name, product.brand].filter(Boolean).join(", "),
              `${t("preview.per100")}: ${kcalLine(product.kcal, ctx.locale)}, ${figures}`,
              t("command.codeLog", { name: product.name }),
            ].join("\n"),
          };
        } catch (error: unknown) {
          if (!(error instanceof FoodError)) throw error;
          return {
            reply: `${t(`errors.${error.code}.title`)}. ${t(`errors.${error.code}.action`)}`,
          };
        }
      },
    },
  ];
}
