import { addDays, defineView, todayIn, type UiNode, type ViewDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { formatMinutes } from "../shared/duration.ts";
import { overview } from "./overview.ts";
import type { Services } from "./services.ts";
import { dayMonth, sliceName } from "./words.ts";

const MAX_ROWS = 6;

export function screenViews(services: Services): ViewDefinition[] {
  const day = defineView({
    id: "screentime.today",
    title: { ru: "Экранное время за день", en: "Screen time of a day" },
    params: z.object({}),
    widget: { kind: "list", maxItems: MAX_ROWS },
    // the figures of a day arrive in the evening, so yesterday's stand until then
    load: async ({ ctx }) => {
      const today = todayIn(ctx.timeZone, services.now());
      const latest = await services.usage.latest(ctx.userId, today);
      const date = latest !== null && latest >= addDays(today, -1) ? latest : today;
      return { locale: ctx.locale, found: await overview(services, ctx, { period: "day", date }) };
    },
    render: ({ locale, found }, t): UiNode => {
      const over = found.limits.filter((limit) => limit.over);
      return {
        type: "card",
        title: t("view.today"),
        sub: found.date === found.today ? t("view.forToday") : dayMonth(found.date),
        children:
          found.total === 0
            ? [{ type: "empty", title: t("view.empty"), text: t("view.emptyText"), icon: "clock" }]
            : [
                {
                  type: "stat",
                  label: t("view.total"),
                  value: formatMinutes(found.total, locale),
                },
                {
                  type: "list",
                  items: found.shares.slice(0, MAX_ROWS).map((share) => {
                    const warned = over.some((limit) => limit.categoryId === share.key);
                    return {
                      type: "row",
                      icon: warned ? "warning-circle" : "circle",
                      title: sliceName(share.key, found.categories, locale),
                      meta: formatMinutes(share.minutes, locale),
                      ...(warned && { tone: "deg", note: t("view.over") }),
                    };
                  }),
                },
              ],
        footer: {
          type: "link",
          label: t("view.open"),
          to: found.total === 0 ? "/m/screentime" : `/m/screentime/${found.date}`,
        },
      };
    },
  });

  const week = defineView({
    id: "screentime.week",
    title: { ru: "Экранное время за неделю", en: "Screen time of a week" },
    params: z.object({ date: z.iso.date().optional().describe("any day of the week") }),
    load: async ({ params, ctx }) => ({
      locale: ctx.locale,
      found: await overview(services, ctx, { period: "week", date: params.date }),
    }),
    render: ({ locale, found }, t): UiNode => ({
      type: "card",
      title: t("view.week"),
      ...(found.days > 0 && {
        sub: t("view.average", { time: formatMinutes(found.average, locale) }),
      }),
      children:
        found.total === 0
          ? [{ type: "empty", title: t("view.empty"), text: t("view.emptyText"), icon: "clock" }]
          : [
              {
                type: "chart",
                kind: "bar",
                label: t("view.hours"),
                unit: t("view.hourUnit"),
                values: found.columns.map((column) => Math.round(column.total / 6) / 10),
                labels: found.columns.map((column) => dayMonth(column.from)),
              },
              {
                type: "list",
                items: found.shares.slice(0, MAX_ROWS).map((share) => ({
                  type: "row",
                  icon: "circle",
                  title: sliceName(share.key, found.categories, locale),
                  meta: formatMinutes(share.minutes, locale),
                  note: `${Math.round(share.share * 100)}%`,
                })),
              },
            ],
      footer: { type: "link", label: t("view.open"), to: "/m/screentime" },
    }),
  });

  return [day, week];
}
