import { defineView, type UiNode, type ViewDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { adviceText } from "../shared/advice.ts";
import { dayShort } from "../shared/format.ts";
import { WATER_STEP_ML } from "../shared/limits.ts";
import { dayOf } from "./actions/day.ts";
import { reportOf } from "./actions/report.ts";
import { itemsLine, kcalLine, macroLine } from "./present.ts";
import type { Services } from "./services.ts";

const MAX_ROWS = 7;

export function foodViews(services: Services): ViewDefinition[] {
  const today = defineView({
    id: "food.today",
    title: { ru: "Остаток на сегодня", en: "Left for today" },
    params: z.object({}),
    widget: { kind: "card" },
    load: async ({ ctx }) => ({ locale: ctx.locale, day: await dayOf(services, ctx) }),
    render: ({ locale, day }, t): UiNode => {
      const { totals, target } = day;
      const left = target.kcal === null ? null : Math.round(target.kcal - totals.kcal);
      const meters = (["protein", "fat", "carbs"] as const).flatMap((macro) => {
        const goal = target[macro];
        if (goal === null) return [];
        const label = `${t(`macro.${macro}`)}: ${t("unit.of", { done: Math.round(totals[macro]), goal })}`;
        return [{ type: "meter", value: Math.min(totals[macro], goal), max: goal, label }];
      });
      const first = day.advice[0];
      return {
        type: "card",
        title: t("view.today"),
        ...(target.bonus > 0 && { sub: t("view.bonus", { n: target.bonus }) }),
        children: [
          left === null
            ? { type: "stat", label: t("view.eaten"), value: kcalLine(totals.kcal, locale) }
            : {
                type: "stat",
                label: t(left >= 0 ? "view.left" : "view.over"),
                value: kcalLine(Math.abs(left), locale),
                trend: {
                  text: t("unit.of", { done: totals.kcal, goal: target.kcal ?? 0 }),
                  tone: left >= 0 ? "mut" : "deg",
                },
              },
          ...meters,
          ...(meters.length === 0 && totals.kcal > 0
            ? [{ type: "text", text: macroLine(totals, locale) }]
            : []),
          ...(target.water === null
            ? []
            : [
                {
                  type: "meter",
                  value: Math.min(day.water, target.water),
                  max: target.water,
                  label: `${t("water.title")}: ${t("unit.of", { done: day.water, goal: target.water })}`,
                },
              ]),
          ...(first ? [{ type: "text", text: adviceText(first, t) }] : []),
        ],
        actions: [
          {
            type: "button",
            label: `+${t("water.add", { n: WATER_STEP_ML })}`,
            action: { tool: "food.water", input: { ml: WATER_STEP_ML } },
          },
        ],
        footer: { type: "link", label: t("view.open"), to: "/m/food" },
      };
    },
  });

  const week = defineView({
    id: "food.week",
    title: { ru: "Питание за неделю", en: "Food of the week" },
    params: z.object({}),
    load: async ({ ctx }) => ({
      locale: ctx.locale,
      report: await reportOf(services, ctx, "week"),
    }),
    render: ({ locale, report }, t): UiNode => {
      const logged = report.days.filter((day) => day.meals > 0);
      return {
        type: "card",
        title: t("view.week"),
        ...(report.averages && {
          sub: t("view.average", { kcal: report.averages.kcal, days: report.averages.days }),
        }),
        children:
          logged.length === 0
            ? [{ type: "empty", title: t("view.empty"), text: t("view.emptyText"), icon: "heart" }]
            : [
                {
                  type: "chart",
                  kind: "bar",
                  label: t("chart.energy"),
                  unit: t("unit.kcal"),
                  values: report.days.map((day) => day.kcal),
                  labels: report.days.map((day) => day.date.slice(8, 10)),
                },
                {
                  type: "list",
                  items: logged
                    .toReversed()
                    .slice(0, MAX_ROWS)
                    .map((day) => ({
                      type: "row",
                      title: dayShort(day.date, locale),
                      note: macroLine(day, locale),
                      meta: kcalLine(day.kcal, locale),
                    })),
                },
              ],
        footer: { type: "link", label: t("view.open"), to: "/m/food/progress" },
      };
    },
  });

  const meals = defineView({
    id: "food.meals",
    title: { ru: "Приёмы пищи за день", en: "Meals of a day" },
    params: z.object({}),
    load: async ({ ctx }) => ({ locale: ctx.locale, day: await dayOf(services, ctx) }),
    render: ({ locale, day }, t): UiNode => ({
      type: "card",
      title: t("view.meals"),
      sub: kcalLine(day.totals.kcal, locale),
      children:
        day.meals.length === 0
          ? [{ type: "empty", title: t("view.empty"), text: t("view.emptyText"), icon: "heart" }]
          : [
              {
                type: "list",
                items: day.meals.map((meal) => ({
                  type: "row",
                  title: t(`meal.${meal.kind}`),
                  note: itemsLine(meal, locale),
                  meta: kcalLine(meal.totals.kcal, locale),
                  to: `/m/food/${meal.id}`,
                })),
              },
            ],
      footer: { type: "link", label: t("view.open"), to: "/m/food" },
    }),
  });

  return [today, week, meals];
}
