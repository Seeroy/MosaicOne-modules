import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { useGarage } from "../api/use-car.ts";
import { Loaded } from "../common/Loaded.tsx";
import { NoCars } from "../common/NoCars.tsx";
import { CarCard } from "./CarCard.tsx";
import { CarDialog } from "./CarDialog.tsx";

/** The screen at `/m/car/cars`: the garage with the cars that left it */
export function GarageScreen() {
  const t = useT();
  const navigate = useNavigate();
  const garage = useGarage();
  const [adding, setAdding] = useState(false);
  return (
    <Page>
      <PageHeader
        title={t("garage.title")}
        subtitle={t("garage.subtitle")}
        actions={
          <Button variant="primary" data-tour="car-add" onClick={() => setAdding(true)}>
            <Plus weight="bold" aria-hidden="true" />
            {t("garage.add")}
          </Button>
        }
      />
      <Loaded query={garage}>
        {({ cars }) =>
          cars.length === 0 ? (
            <NoCars onAdd={() => setAdding(true)} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cars.map((car) => (
                <CarCard key={car.id} car={car} onOpen={(id) => navigate(`/m/car/cars/${id}`)} />
              ))}
            </div>
          )
        }
      </Loaded>
      {adding && <CarDialog car={undefined} onClose={() => setAdding(false)} />}
    </Page>
  );
}
