import { useLocale, useT } from "@mosaic/sdk/frontend";
import { CalendarDots, Coins, GasPump } from "@phosphor-icons/react";
import type { PaceData } from "../../shared/screens-contract.ts";
import { Steps } from "../charts/Steps.tsx";
import { money, number } from "../common/format.ts";
import { Stat } from "../common/Stat.tsx";

export function PaceFigures({ data }: { data: PaceData }) {
  const t = useT();
  const locale = useLocale();
  const currency = data.car?.currency ?? "RUB";
  const sum = (value: number | null) => (value === null ? "-" : money(value, currency, locale));
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Stat
        icon={CalendarDots}
        label={t("overview.perDay")}
        value={data.kmPerDay === null ? "-" : t("units.km", { n: number(data.kmPerDay, locale) })}
      />
      <Stat
        icon={Coins}
        label={t("overview.costPerDay")}
        value={sum(data.costPerDay)}
        hint={t("pace.fuelPart", { sum: sum(data.fuelCostPerDay) })}
      />
      <div className="col-span-2 grid sm:col-span-1">
        <Stat
          icon={GasPump}
          label={t("pace.lasts")}
          value={
            data.fuel?.days === null || data.fuel === null
              ? "-"
              : t("units.days", { n: Math.round(data.fuel.days) })
          }
          hint={
            data.fuel
              ? t("view.range", { km: t("units.km", { n: number(data.fuel.remainingKm, locale) }) })
              : t("summary.fuelUnknown")
          }
        >
          {data.fuel && <Steps share={data.fuel.share} label={t("overview.tank")} />}
        </Stat>
      </div>
    </div>
  );
}
