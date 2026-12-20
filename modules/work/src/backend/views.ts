import { defineView, type UiNode, utcToLocal, type ViewDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { formatDuration, toHours } from "../duration.ts";
import { Day, PeriodName } from "./schemas.ts";
import type { Current, PeriodReport, Summary } from "./summary.ts";
import { titleOf } from "./words.ts";

const MAX_PROJECTS = 8;

const dayLabel = (day: string, locale: string, month: boolean): string =>
  month
    ? String(Number(day.slice(8)))
    : new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(
        new Date(`${day}T00:00:00Z`),
      );

type Today = Current & { locale: string; timeZone: string };
type Reported = PeriodReport & { locale: string };

export function workViews(summary: Summary): ViewDefinition[] {
  const today = defineView({
    id: "work.today",
    title: { ru: "Сегодня отработано", en: "Worked today" },
    params: z.object({}),
    widget: { kind: "card" },
    load: async ({ ctx }): Promise<Today> => ({
      ...(await summary.current(ctx)),
      locale: ctx.locale,
      timeZone: ctx.timeZone,
    }),
    render: (data, t): UiNode => {
      const { running, locale } = data;
      const week = formatDuration(data.weekMinutes, locale);
      const children: UiNode[] = [
        {
          type: "stat",
          label: t("view.today"),
          value: formatDuration(data.todayMinutes, locale),
        },
        data.normMinutes === null
          ? { type: "kv", items: [{ label: t("view.week"), value: week }] }
          : {
              type: "meter",
              value: toHours(data.weekMinutes),
              max: toHours(data.normMinutes),
              label: t("view.weekHours"),
            },
      ];
      if (running)
        children.push({
          type: "list",
          items: [
            {
              type: "row",
              icon: "timer",
              title: titleOf(running, t("view.noProject")),
              meta: t("view.since", {
                time: utcToLocal(running.startedAt, data.timeZone).slice(11),
              }),
              to: `/m/work/${running.id}`,
            },
          ],
        });
      return {
        type: "card",
        title: t("view.title"),
        children,
        actions: [
          running
            ? {
                type: "button",
                label: t("view.stop"),
                variant: "primary",
                action: { tool: "work.stop", input: {} },
              }
            : {
                type: "button",
                label: t("view.start"),
                variant: "primary",
                action: { tool: "work.start", input: {} },
              },
        ],
        footer: { type: "link", label: t("view.open"), to: "/m/work" },
      };
    },
  });

  const report = defineView({
    id: "work.report",
    title: { ru: "Отчёт о работе", en: "Work report" },
    params: z.object({ period: PeriodName.default("week"), date: Day.optional() }),
    widget: { kind: "card" },
    load: async ({ params, ctx }): Promise<Reported> => ({
      ...(await summary.period(ctx, params.period, params.date)),
      locale: ctx.locale,
    }),
    render: ({ report: found, normMinutes, locale }, t): UiNode => {
      const total = formatDuration(found.totalMinutes, locale);
      const children: UiNode[] = [
        {
          type: "stat",
          label:
            normMinutes === null
              ? t("view.total")
              : t("view.ofNorm", { norm: formatDuration(normMinutes, locale) }),
          value: total,
        },
      ];
      if (found.totalMinutes === 0)
        children.push({ type: "empty", title: t("view.empty"), icon: "clock" });
      else {
        if (found.days.length > 1)
          children.push({
            type: "chart",
            kind: "bar",
            label: t("view.byDay"),
            values: found.days.map((day) => toHours(day.minutes)),
            labels: found.days.map((day) => dayLabel(day.date, locale, found.days.length > 7)),
          });
        children.push({
          type: "list",
          items: found.projects.slice(0, MAX_PROJECTS).map((project) => ({
            type: "row",
            title: project.name ?? t("view.noProject"),
            meta: formatDuration(project.minutes, locale),
          })),
        });
      }
      return {
        type: "card",
        title: t("view.report"),
        sub: found.first === found.last ? found.first : `${found.first} - ${found.last}`,
        children,
        footer: { type: "link", label: t("view.open"), to: "/m/work" },
      };
    },
  });

  return [today, report];
}
