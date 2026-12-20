import { RelatedRecords, useNavigate } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { OverviewData } from "../../shared/screens-contract.ts";
import { chooseCar } from "../common/use-chosen-car.ts";
import { CarHero } from "../overview/CarHero.tsx";
import { CarActions } from "./CarActions.tsx";
import { CarButtons } from "./CarButtons.tsx";
import { CarSpecs } from "./CarSpecs.tsx";
import { HubTiles } from "./HubTiles.tsx";
import { SaleDialog } from "./SaleDialog.tsx";

/** one car of the garage: its face, the ways into its sections, what it is and what can be done */
export function CarProfile({ data }: { data: OverviewData }) {
  const navigate = useNavigate();
  const [selling, setSelling] = useState(false);
  const { car } = data;
  const go = (to: string) => {
    chooseCar(car.id);
    navigate(to);
  };
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <CarHero
          car={car}
          eyebrow={[car.make, car.model, car.year].filter(Boolean).join(" ")}
          osago={data.osago}
          onOsago={() => go("/m/car/insurance")}
        />
        <CarButtons car={car} />
      </div>
      <HubTiles data={data} onOpen={go} />
      <CarSpecs car={car} />
      <CarActions car={car} onSell={() => setSelling(true)} onGone={() => go("/m/car/cars")} />
      <RelatedRecords entity="car" id={car.id} />
      {selling && <SaleDialog car={car} onClose={() => setSelling(false)} />}
    </div>
  );
}
