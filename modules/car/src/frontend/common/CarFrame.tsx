import { Page, PageHeader } from "@mosaic/ui/components/page";
import type { ReactNode } from "react";
import type { CarView } from "../../shared/contract.ts";
import { useGarage } from "../api/use-car.ts";
import { CarSelect } from "./CarSelect.tsx";
import { Loaded } from "./Loaded.tsx";
import { NoCars } from "./NoCars.tsx";
import { chooseCar, useChosenCar } from "./use-chosen-car.ts";

/** the frame of a screen about one car: its heading, the car switcher and the car itself */
export function CarFrame({
  title,
  subtitle,
  actions,
  head,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: (car: CarView) => ReactNode;
  /** a heading of its own in place of the usual one, once the car is known */
  head?: (car: CarView, cars: readonly CarView[]) => ReactNode;
  children: (car: CarView) => ReactNode;
}) {
  const garage = useGarage();
  const cars = garage.data?.cars ?? [];
  const car = useChosenCar(cars);
  return (
    <Page>
      {head && car ? (
        head(car, cars)
      ) : (
        <PageHeader
          title={title}
          subtitle={subtitle}
          actions={
            car && (
              <div className="flex flex-wrap items-center gap-2">
                {cars.length > 1 && <CarSelect cars={cars} value={car.id} onChange={chooseCar} />}
                {actions?.(car)}
              </div>
            )
          }
        />
      )}
      <Loaded query={garage}>{() => (car ? children(car) : <NoCars />)}</Loaded>
    </Page>
  );
}
