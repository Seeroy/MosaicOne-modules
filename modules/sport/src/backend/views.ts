import {
  defineView,
  type Translate,
  type UiNode,
  todayIn,
  type ViewDefinition,
  type ViewRunContext,
} from "@mosaic/sdk";
import { z } from "zod";
import type { Workout } from "../domain/model.ts";
import { METRICS_OF } from "../domain/progress.ts";
import { shiftDay, weekStart } from "../shared/days.ts";
import { formatMinutes } from "../shared/format.ts";
import { exerciseScreen, summariesOf } from "./overview.ts";
import { titleOf } from "./present.ts";
import type { Services } from "./services.ts";
import { dayMonth, recordText } from "./words.ts";

const MAX_ROWS = 8;
const MAX_POINTS = 12;

const rowOf = (workout: Workout, today: string, locale: string, t: Translate): UiNode => {
  const planned = workout.status === "planned";
  return {
    type: "row",
    icon: planned ? "calendar" : "check-circle",
    title: titleOf(workout, locale),
    meta: [dayMonth(workout.date), workout.time].filter(Boolean).join(" "),
    ...(workout.minutes !== null && { note: formatMinutes(workout.minutes, locale) }),
    to: `/m/sport/${workout.id}`,
    ...(planned && workout.date < today && { tone: "deg" }),
    ...(planned &&
      workout.date <= today && {
        actions: [
          {
            type: "button",
            label: t("view.done"),
            action: { tool: "sport.complete_workout", input: { id: workout.id } },
          },
        ],
      }),
  };
};

export function sportViews(services: Services): ViewDefinition[] {
  const week = defineView({
    id: "sport.week",
    title: { ru: "Тренировки недели", en: "Workouts of the week" },
    params: z.object({}),
    widget: { kind: "list", maxItems: MAX_ROWS },
    load: async ({ ctx }: { ctx: ViewRunContext }) => {
      const today = todayIn(ctx.timeZone, services.now());
      const from = weekStart(today);
      const found = await services.workouts.list(ctx.userId, { from, to: shiftDay(from, 7) });
      return { today, locale: ctx.locale, workouts: found.toReversed() };
    },
    render: ({ today, locale, workouts }, t): UiNode => {
      const shown = workouts.filter((item) => item.status !== "skipped");
      const done = shown.filter((item) => item.status === "done").length;
      return {
        type: "card",
        title: t("view.week"),
        ...(shown.length > 0 && { sub: t("view.weekDone", { done, total: shown.length }) }),
        children: [
          shown.length === 0
            ? { type: "empty", title: t("view.weekEmpty"), icon: "calendar" }
            : {
                type: "list",
                items: shown.slice(0, MAX_ROWS).map((item) => rowOf(item, today, locale, t)),
              },
        ],
        footer: { type: "link", label: t("view.open"), to: "/m/sport" },
      };
    },
  });

  const records = defineView({
    id: "sport.records",
    title: { ru: "Личные рекорды", en: "Personal records" },
    params: z.object({}),
    widget: { kind: "list", maxItems: MAX_ROWS },
    load: async ({ ctx }: { ctx: ViewRunContext }) => {
      const [journal, exercises] = await Promise.all([
        services.workouts.list(ctx.userId),
        services.exercises.list(ctx.userId),
      ]);
      return { locale: ctx.locale, exercises: summariesOf(exercises, journal) };
    },
    render: ({ locale, exercises }, t): UiNode => ({
      type: "card",
      title: t("view.records"),
      children: [
        exercises.length === 0
          ? { type: "empty", title: t("view.noRecords"), icon: "star" }
          : {
              type: "list",
              items: exercises.slice(0, MAX_ROWS).map((item) => ({
                type: "row",
                icon: "star",
                title: item.name,
                ...(item.headline && {
                  meta: recordText(item.headline, locale),
                  note: dayMonth(item.headline.date),
                }),
                to: `/m/sport/progress/${item.id}`,
              })),
            },
      ],
      footer: { type: "link", label: t("view.open"), to: "/m/sport/progress" },
    }),
  });

  const progress = defineView({
    id: "sport.progress",
    title: { ru: "Прогресс упражнения", en: "Progress of an exercise" },
    params: z.object({ exercise: z.string().min(1).max(80).describe("its name or id") }),
    load: ({ params, ctx }) => exerciseScreen(services, ctx, params.exercise),
    render: ({ exercise, series }, t): UiNode => {
      const metric = METRICS_OF[exercise.measure][0];
      const points = series.find((item) => item.metric === metric)?.points.slice(-MAX_POINTS) ?? [];
      return {
        type: "card",
        title: exercise.name,
        children: [
          points.length === 0
            ? { type: "empty", title: t("view.noRecords"), icon: "star" }
            : {
                type: "chart",
                kind: "line",
                label: [t(`metric.${metric}`), t(`unit.${metric}`)].filter(Boolean).join(", "),
                values: points.map((point) => point.value),
                labels: points.map((point) => dayMonth(point.date)),
              },
        ],
        footer: { type: "link", label: t("view.open"), to: `/m/sport/progress/${exercise.id}` },
      };
    },
  });

  return [week, records, progress];
}
