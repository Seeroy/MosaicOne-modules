import { useT } from "@mosaic/sdk/frontend";
import { ListChecks, ShieldCheck, Tire, Wrench } from "@phosphor-icons/react";
import type { OverviewData } from "../../shared/screens-contract.ts";
import { HubTile } from "./HubTile.tsx";

export function HubTiles({ data, onOpen }: { data: OverviewData; onOpen: (to: string) => void }) {
  const t = useT();
  const { tires, osago } = data;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <HubTile
        icon={Wrench}
        tone={2}
        label={t("service.title")}
        value={data.dueCount > 0 ? t("service.due", { n: data.dueCount }) : t("service.fine")}
        onClick={() => onOpen("/m/car/service")}
      />
      <HubTile
        icon={Tire}
        tone={3}
        label={t("tires.title")}
        value={tires ? `${tires.percent}%` : "-"}
        onClick={() => onOpen("/m/car/tires")}
      />
      <HubTile
        icon={ShieldCheck}
        tone={4}
        label={t("insurance.title")}
        value={osago ? t("units.days", { n: Math.max(osago.daysLeft, 0) }) : "-"}
        onClick={() => onOpen("/m/car/insurance")}
      />
      <HubTile
        icon={ListChecks}
        tone={"accent"}
        label={t("schedule.title")}
        value={t("schedule.count", { n: data.scheduleCount })}
        onClick={() => onOpen("/m/car/schedule")}
      />
    </div>
  );
}
