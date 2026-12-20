import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { CalendarDots, Coins, Drop, GasPump } from "@phosphor-icons/react";
import type { OverviewData } from "../../shared/screens-contract.ts";
import { MiniBars } from "../charts/MiniBars.tsx";
import { MiniLine } from "../charts/MiniLine.tsx";
import { Steps } from "../charts/Steps.tsx";
import { monthName, number, wholeMoney } from "../common/format.ts";
import { PaceTile } from "./PaceTile.tsx";

const NONE = "-";

export function PaceTiles({ data }: { data: OverviewData }) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const { summary, car } = data;
  const pace = () => navigate("/m/car/pace");
  const stats = () => navigate("/m/car/stats");
  const months = (value: (month: (typeof data.trend)[number]) => [number, string]) =>
    data.trend.map((month) => {
      const [amount, said] = value(month);
      return { key: month.key, value: amount, said: `${monthName(month.key, locale)}: ${said}` };
    });
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <PaceTile
        icon={CalendarDots}
        label={t("overview.perDay")}
        value={summary.kmPerDay === null ? NONE : number(summary.kmPerDay, locale)}
        note={t("overview.km")}
        onClick={pace}
      >
        <MiniBars
          label={t("overview.perDay")}
          values={months((month) => [
            month.kmPerDay,
            t("summary.perDay", { n: number(month.kmPerDay, locale, 1) }),
          ])}
        />
      </PaceTile>
      <PaceTile
        icon={GasPump}
        label={t("summary.fuel")}
        value={summary.fuel ? number(summary.fuel.remainingKm, locale) : NONE}
        note={summary.fuel ? t("overview.km") : t("summary.fuelUnknown")}
        onClick={pace}
      >
        <Steps share={summary.fuel?.share ?? 0} label={t("overview.tank")} />
      </PaceTile>
      <PaceTile
        icon={Drop}
        label={t("overview.consumption")}
        value={summary.consumption === null ? NONE : number(summary.consumption, locale, 1)}
        note={`${t("overview.per100")}, ${t(`consumptionModes.${summary.consumptionMode}`)}`}
        onClick={stats}
      >
        <MiniLine
          label={t("overview.consumption")}
          values={data.consumption.map((value, index) => ({
            key: String(index),
            value,
            said: t("units.per100", { n: number(value, locale, 1) }),
          }))}
        />
      </PaceTile>
      <PaceTile
        icon={Coins}
        label={t("overview.costPerDay")}
        value={
          summary.costPerDay === null ? NONE : wholeMoney(summary.costPerDay, car.currency, locale)
        }
        note={t("overview.allSpending")}
        onClick={pace}
      >
        <MiniBars
          label={t("overview.costPerDay")}
          values={months((month) => [
            month.costPerDay,
            wholeMoney(month.costPerDay, car.currency, locale),
          ])}
        />
      </PaceTile>
    </div>
  );
}
