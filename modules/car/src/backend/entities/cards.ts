import { describeWhen, type OwnerContext, type ViewDefinition } from "@mosaic/sdk";
import type { z } from "zod";
import { completeFuel, sumOfItems } from "../../domain/fuel-sums.ts";
import {
  CarFields,
  ExpenseFields,
  FuelFields,
  MileageFields,
  RepairFields,
  ScheduleFields,
  TireSwapFields,
  TireWorkFields,
} from "../../shared/input.ts";
import { toMinor, toMl } from "../../shared/units.ts";
import { findCar } from "../actions/cars.ts";
import type { Car } from "../model.ts";
import type { Services } from "../services.ts";
import { kmText, litersText, moneyText, numberText, wordsOf } from "../words.ts";
import { card, type Row } from "./card.ts";
import { cardOf } from "./names.ts";
import { policyCard } from "./policy-card.ts";

export function draftCards(services: Services): ViewDefinition[] {
  // a card of a car that is gone or archived still has to be drawn
  const carFor = async (ctx: OwnerContext, ref: string | undefined): Promise<Car | null> =>
    findCar(services, ctx.userId, ref).catch(() => null);

  const line = async (
    ctx: OwnerContext,
    payload: z.output<typeof MileageFields> & { place?: string | undefined },
    amount: number | undefined,
  ) => {
    const t = wordsOf(ctx.locale);
    const car = await carFor(ctx, payload.car);
    const rows: Row[] = [
      [t("fields.car"), car?.name ?? payload.car],
      [t("fields.date"), payload.date && describeWhen(payload.date, ctx.timeZone, ctx.locale)],
      [
        t("fields.odometer"),
        payload.odometer === undefined ? undefined : kmText(payload.odometer, ctx.locale),
      ],
      [t("fields.place"), payload.place],
      [t("fields.note"), payload.note],
    ];
    const money =
      amount === undefined
        ? undefined
        : moneyText(toMinor(amount), car?.currency ?? "RUB", ctx.locale);
    return { t, car, rows, money };
  };

  return [
    card(cardOf("fuel"), { ru: "Заправка", en: "Fill-up" }, FuelFields, async (payload, ctx) => {
      const sums = completeFuel(payload);
      const { t, car, rows, money } = await line(ctx, payload, sums.cost);
      return {
        title: money ?? t("types.fuel"),
        sub: t("types.fuel"),
        rows: [
          ...rows,
          [
            t("fields.liters"),
            sums.liters === undefined ? undefined : litersText(toMl(sums.liters), ctx.locale),
          ],
          [
            t("fields.pricePerLiter"),
            sums.pricePerLiter === undefined
              ? undefined
              : moneyText(toMinor(sums.pricePerLiter), car?.currency ?? "RUB", ctx.locale),
          ],
          [t("fields.grade"), payload.grade],
          [t("fields.fullTank"), payload.fullTank === false ? t("common.no") : t("common.yes")],
        ],
      };
    }),
    card(cardOf("repair"), { ru: "Ремонт", en: "Repair" }, RepairFields, async (payload, ctx) => {
      const { t, car, rows, money } = await line(
        ctx,
        payload,
        payload.cost ?? sumOfItems(payload.items ?? []),
      );
      return {
        title: payload.title ?? t("types.repair"),
        sub: money,
        rows: [
          ...rows,
          ...(payload.items ?? []).map((item): Row => [
            t(`itemKinds.${item.kind}`),
            [
              item.name,
              item.quantity && item.quantity !== 1
                ? `x ${numberText(item.quantity, ctx.locale, 3)}`
                : "",
              item.unitPrice === undefined
                ? ""
                : moneyText(toMinor(item.unitPrice), car?.currency ?? "RUB", ctx.locale),
            ]
              .filter(Boolean)
              .join(" "),
          ]),
        ],
      };
    }),
    card(
      cardOf("expense"),
      { ru: "Расход", en: "Expense" },
      ExpenseFields,
      async (payload, ctx) => {
        const { t, rows, money } = await line(ctx, payload, payload.cost);
        return {
          title: money ?? t("types.expense"),
          sub: payload.title ?? t(`categories.${payload.category}`),
          rows: [[t("fields.category"), t(`categories.${payload.category}`)], ...rows],
        };
      },
    ),
    card(
      cardOf("mileage"),
      { ru: "Пробег", en: "Odometer" },
      MileageFields,
      async (payload, ctx) => {
        const { t, rows } = await line(ctx, payload, undefined);
        return { title: t("types.mileage"), rows };
      },
    ),
    card(
      cardOf("tireWork"),
      { ru: "Шиномонтаж", en: "Tyre work" },
      TireWorkFields,
      async (payload, ctx) => {
        const { t, rows, money } = await line(ctx, payload, payload.cost);
        return {
          title: payload.title ?? t(`tireActions.${payload.action}`),
          sub: money,
          rows: [
            [t("fields.action"), t(`tireActions.${payload.action}`)],
            [t("fields.season"), payload.season && t(`seasons.${payload.season}`)],
            ...rows,
          ],
        };
      },
    ),
    card(
      cardOf("tireSwap"),
      { ru: "Смена шин", en: "Tyre swap" },
      TireSwapFields,
      async (payload, ctx) => {
        const { t, car, rows, money } = await line(ctx, payload, payload.cost);
        const set =
          payload.setId && car
            ? (await services.tires.sets(ctx.userId, car.id)).find(
                (item) => item.id === payload.setId,
              )
            : undefined;
        const words = set ?? payload;
        return {
          title: [words.brand, words.model].filter(Boolean).join(" ") || t("entry.newSet"),
          sub: money,
          rows: [
            [t("fields.season"), words.season && t(`seasons.${words.season}`)],
            [t("fields.size"), words.size ?? undefined],
            ...rows,
          ],
        };
      },
    ),
    card(cardOf("car"), { ru: "Машина", en: "Car" }, CarFields, async (payload, ctx) => {
      const t = wordsOf(ctx.locale);
      const made = [payload.make, payload.model].filter(Boolean).join(" ");
      return {
        title: payload.name ?? (made || payload.car || t("car.unnamed")),
        sub: payload.car === undefined ? t("car.new") : t("car.change"),
        rows: [
          [t("fields.year"), payload.year?.toString()],
          [t("fields.plate"), payload.plate],
          [t("fields.color"), payload.color],
          [t("fields.fuelType"), payload.fuelType && t(`fuelTypes.${payload.fuelType}`)],
          [
            t("fields.tankLiters"),
            payload.tankLiters === undefined
              ? undefined
              : litersText(toMl(payload.tankLiters), ctx.locale),
          ],
          [t("fields.powerHp"), payload.powerHp?.toString()],
          [
            t("fields.odometer"),
            payload.odometer === undefined ? undefined : kmText(payload.odometer, ctx.locale),
          ],
        ],
      };
    }),
    card(
      cardOf("schedule"),
      { ru: "Регламент ТО", en: "Maintenance schedule" },
      ScheduleFields,
      async (payload, ctx) => {
        const t = wordsOf(ctx.locale);
        const car = await carFor(ctx, payload.car);
        return {
          title: t("schedule.title"),
          sub: car?.name,
          rows: payload.items.map((item): Row => [
            item.title,
            [
              item.intervalKm && kmText(item.intervalKm, ctx.locale),
              item.intervalMonths && t("units.months", { n: item.intervalMonths }),
            ]
              .filter(Boolean)
              .join(", "),
          ]),
        };
      },
    ),
    policyCard(services),
  ];
}
