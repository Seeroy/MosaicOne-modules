import { defineView, type OwnerContext, type UiNode, type ViewDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { CarRef } from "../shared/input.ts";
import { dueWords } from "../shared/due.ts";
import { toMinor } from "../shared/units.ts";
import { findCar } from "./actions/cars.ts";
import { overviewScreen } from "./actions/overview-screen.ts";
import type { Services } from "./services.ts";
import { kmText, moneyText, numberText, wordsOf } from "./words.ts";

const TONE = { ok: "up", soon: "deg", overdue: "down" } as const;

async function load(services: Services, ctx: OwnerContext, ref: string | undefined) {
  const car = await findCar(services, ctx.userId, ref).catch(() => null);
  return { ctx, data: car && (await overviewScreen(services, ctx, car.id)) };
}

type Loaded = Awaited<ReturnType<typeof load>>;

function render({ ctx, data }: Loaded): UiNode {
  const t = wordsOf(ctx.locale);
  if (!data) {
    return {
      type: "card",
      title: t("screen.title"),
      children: [{ type: "empty", title: t("view.empty"), text: t("view.emptyText"), icon: "car" }],
      footer: { type: "link", label: t("view.open"), to: "/m/car/cars" },
    };
  }
  const { car, summary, due, osago, month } = data;
  const rows = [
    summary.consumption !== null && {
      label: t("summary.consumption"),
      value: numberText(summary.consumption, ctx.locale, 1),
    },
    {
      label: t("summary.month"),
      value: moneyText(toMinor(month.total), car.currency, ctx.locale),
    },
    osago && {
      label: t("policyKinds.osago"),
      value:
        osago.daysLeft < 0 ? t("view.ended") : t("units.days", { n: Math.max(0, osago.daysLeft) }),
    },
  ].filter((row) => row !== false && row !== null);
  return {
    type: "card",
    title: car.name,
    ...(car.plate && { sub: car.plate }),
    children: [
      {
        type: "stat",
        label: t("summary.odometer"),
        value: summary.odometer === null ? "-" : kmText(summary.odometer, ctx.locale),
        ...(summary.kmPerDay !== null && {
          trend: {
            text: t("summary.perDay", { n: numberText(summary.kmPerDay, ctx.locale) }),
            tone: "mut",
          },
        }),
      },
      ...(summary.fuel
        ? [
            {
              type: "meter",
              value: Math.round(summary.fuel.share * 100),
              max: 100,
              label: t("view.range", { km: kmText(summary.fuel.remainingKm, ctx.locale) }),
            },
          ]
        : []),
      { type: "kv", items: rows },
      ...(due.length > 0
        ? [
            {
              type: "list",
              items: due.map((reminder) => ({
                type: "row",
                title: reminder.title,
                meta: dueWords(reminder, t, (value) => numberText(value, ctx.locale)),
                to: `/m/car/service/${reminder.id}`,
                badges:
                  reminder.state === "ok"
                    ? []
                    : [
                        {
                          type: "badge",
                          text: t(`dueStates.${reminder.state}`),
                          tone: TONE[reminder.state],
                        },
                      ],
              })),
            },
          ]
        : []),
      { type: "button", label: t("view.fuel"), action: { navigate: "/m/car/add/fuel" } },
    ],
    footer: { type: "link", label: t("view.open"), to: "/m/car" },
  };
}

/** how the current car stands, on the main screen and as a widget of Telegram */
export const statusView = (services: Services): ViewDefinition =>
  defineView({
    id: "car.status",
    title: { ru: "Состояние машины", en: "State of the car" },
    params: z.object({ car: CarRef.optional() }),
    widget: { kind: "card" },
    load: ({ params, ctx }) => load(services, ctx, params.car),
    render,
  });
