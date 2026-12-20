import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Gauge } from "@phosphor-icons/react";
import { useStats } from "../api/use-screens.ts";
import { Loaded } from "../common/Loaded.tsx";
import { PeriodFilter } from "../common/PeriodFilter.tsx";
import { ReportButton } from "../common/ReportButton.tsx";
import { RowLink } from "../common/RowLink.tsx";
import { usePeriod } from "../common/use-period.ts";
import { ConsumptionCard } from "./ConsumptionCard.tsx";
import { MonthsCard } from "./MonthsCard.tsx";
import { StationsCard } from "./StationsCard.tsx";
import { StructureCard } from "./StructureCard.tsx";
import { TotalCard } from "./TotalCard.tsx";

const PERIODS = ["month", "half", "year", "all", "dates"] as const;

export function StatsBoard({ car }: { car: string }) {
  const t = useT();
  const navigate = useNavigate();
  const period = usePeriod<(typeof PERIODS)[number]>("period", "year");
  const stats = useStats({ ...period.query, car });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PeriodFilter values={PERIODS} state={period} words="periods" />
      <Loaded query={stats}>
        {(data) => {
          const currency = data.car?.currency ?? "RUB";
          return (
            <div className="grid min-w-0 gap-4 lg:grid-cols-2">
              <TotalCard data={data} currency={currency} />
              <MonthsCard months={data.months} currency={currency} />
              <StructureCard spend={data.spend} total={data.total} currency={currency} />
              <ConsumptionCard data={data} />
              <StationsCard stations={data.stations} currency={currency} />
              <div className="flex flex-col gap-3 lg:col-span-2">
                <RowLink
                  icon={Gauge}
                  title={t("pace.title")}
                  note={t("pace.about")}
                  onClick={() => navigate("/m/car/pace")}
                />
                <div className="grid grid-cols-2 gap-2">
                  <ReportButton car={car} kind="csv" className="h-12" />
                  <ReportButton car={car} kind="pdf" className="h-12" />
                </div>
              </div>
            </div>
          );
        }}
      </Loaded>
    </div>
  );
}
