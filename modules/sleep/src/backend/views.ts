import { defineView, todayIn, type UiNode, type ViewDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { formatMinutes } from "../shared/duration.ts";
import { periodOf } from "./actions/insights.ts";
import { latestNight } from "./actions/nights.ts";
import { adviceTonight } from "./actions/tonight.ts";
import type { Services } from "./services.ts";
import { hoursOf, nightName, wordsOf } from "./words.ts";

const TONE = { good: "up", fair: "deg", poor: "down" } as const;
const MAX_ROWS = 7;

export function sleepViews(services: Services): ViewDefinition[] {
  const last = defineView({
    id: "sleep.last",
    title: { ru: "Последняя ночь", en: "Last night" },
    params: z.object({}),
    widget: { kind: "card" },
    load: async ({ ctx }) => {
      const today = todayIn(ctx.timeZone, services.now());
      const [night, advice] = await Promise.all([
        latestNight(services, ctx.userId, today),
        adviceTonight(services, ctx),
      ]);
      return { ctx, night, advice };
    },
    render: ({ ctx, night, advice }, t): UiNode => {
      const words = wordsOf(ctx.locale);
      return {
        type: "card",
        title: t("view.last"),
        ...(night && { sub: nightName(night.date, ctx.timeZone, ctx.locale) }),
        children: night
          ? [
              {
                type: "stat",
                label: [formatMinutes(night.asleep, ctx.locale), hoursOf(night)]
                  .filter(Boolean)
                  .join(", "),
                value: String(night.quality.score),
                trend: { text: words.levels[night.quality.level], tone: TONE[night.quality.level] },
              },
              {
                type: "kv",
                items: [
                  { label: t("view.tonight"), value: words.bedBy(advice.bedTime, advice.wakeTime) },
                ],
              },
            ]
          : [{ type: "empty", title: t("view.empty"), text: t("view.emptyText"), icon: "moon" }],
        footer: {
          type: "link",
          label: t("view.open"),
          to: night ? `/m/sleep/${night.id}` : "/m/sleep",
        },
      };
    },
  });

  const week = defineView({
    id: "sleep.week",
    title: { ru: "Сон за неделю", en: "Sleep of the week" },
    params: z.object({}),
    load: async ({ ctx }) => ({ ctx, found: await periodOf(services, ctx, "week") }),
    render: ({ ctx, found }, t): UiNode => ({
      type: "card",
      title: t("view.week"),
      ...(found.averages && {
        sub: t("view.average", {
          time: formatMinutes(found.averages.asleep, ctx.locale),
          score: found.averages.score,
        }),
      }),
      children:
        found.nights.length === 0
          ? [{ type: "empty", title: t("view.empty"), text: t("view.emptyText"), icon: "moon" }]
          : [
              {
                type: "chart",
                kind: "bar",
                label: t("view.hours"),
                unit: t("view.hourUnit"),
                values: found.nights.map((night) => Math.round(night.asleep / 6) / 10),
                labels: found.nights.map((night) => night.date.slice(8, 10)),
              },
              {
                type: "list",
                items: found.nights
                  .toReversed()
                  .slice(0, MAX_ROWS)
                  .map((night) => ({
                    type: "row",
                    icon: "moon",
                    title: nightName(night.date, ctx.timeZone, ctx.locale),
                    note: formatMinutes(night.asleep, ctx.locale),
                    meta: String(night.quality.score),
                    to: `/m/sleep/${night.id}`,
                  })),
              },
            ],
      footer: { type: "link", label: t("view.open"), to: "/m/sleep/trends" },
    }),
  });

  return [last, week];
}
