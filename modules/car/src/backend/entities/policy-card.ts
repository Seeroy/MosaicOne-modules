import { describeWhen, type ViewDefinition } from "@mosaic/sdk";
import { PolicyFields } from "../../shared/insurance-input.ts";
import { toMinor } from "../../shared/units.ts";
import { findCar } from "../actions/cars.ts";
import type { Services } from "../services.ts";
import { moneyText, wordsOf } from "../words.ts";
import { card, type Row } from "./card.ts";
import { cardOf } from "./names.ts";

export const policyCard = (services: Services): ViewDefinition =>
  card(
    cardOf("policy"),
    { ru: "Страховой полис", en: "Insurance policy" },
    PolicyFields,
    async (payload, ctx) => {
      const t = wordsOf(ctx.locale);
      const car = await findCar(services, ctx.userId, payload.car).catch(() => null);
      const money = (value: number | null | undefined) =>
        value === null || value === undefined
          ? undefined
          : moneyText(toMinor(value), car?.currency ?? "RUB", ctx.locale);
      const day = (value: string | undefined) =>
        value && describeWhen(value, ctx.timeZone, ctx.locale);
      const rows: Row[] = [
        [t("fields.car"), car?.name ?? payload.car],
        [t("fields.insurer"), payload.insurer ?? undefined],
        [t("fields.policyNumber"), payload.number ?? undefined],
        [t("fields.startsOn"), day(payload.startsOn)],
        [t("fields.endsOn"), day(payload.endsOn)],
        [t("fields.premium"), money(payload.premium)],
        [t("fields.sumInsured"), money(payload.sumInsured)],
        [t("fields.franchise"), money(payload.franchise)],
        [t("fields.territory"), payload.territory ?? undefined],
        [
          t("fields.drivers"),
          payload.unlimitedDrivers
            ? t("insurance.unlimited")
            : payload.drivers?.map((driver) => driver.name).join(", "),
        ],
      ];
      return { title: t(`policyKinds.${payload.kind}`), sub: payload.insurer ?? undefined, rows };
    },
  );
