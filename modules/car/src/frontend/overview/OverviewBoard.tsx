import { useNavigate, useT } from "@mosaic/sdk/frontend";
import type { CarView } from "../../shared/contract.ts";
import { useOverview } from "../api/use-screens.ts";
import { Loaded } from "../common/Loaded.tsx";
import { Section } from "../common/Section.tsx";
import { SectionLink } from "../common/SectionLink.tsx";
import { AskBar } from "./AskBar.tsx";
import { CarHero } from "./CarHero.tsx";
import { DueCard } from "./DueCard.tsx";
import { MonthCard } from "./MonthCard.tsx";
import { PaceTiles } from "./PaceTiles.tsx";
import { RecentCard } from "./RecentCard.tsx";

export function OverviewBoard({ car }: { car: CarView }) {
  const t = useT();
  const navigate = useNavigate();
  const overview = useOverview(car.id);
  return (
    <Loaded query={overview}>
      {(data) => (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <CarHero
              car={data.car}
              eyebrow={t("summary.odometer")}
              osago={data.osago}
              onOsago={() => navigate("/m/car/insurance")}
            />
            <AskBar car={data.car.name} />
          </div>
          <Section
            bare
            title={t("overview.pace")}
            action={
              <SectionLink label={t("overview.more")} onClick={() => navigate("/m/car/pace")} />
            }
          >
            <PaceTiles data={data} />
          </Section>
          <div className="grid gap-6 lg:grid-cols-2">
            <DueCard data={data} />
            <MonthCard car={data.car} month={data.month} />
          </div>
          <RecentCard entries={data.recent} currency={data.car.currency} />
        </div>
      )}
    </Loaded>
  );
}
