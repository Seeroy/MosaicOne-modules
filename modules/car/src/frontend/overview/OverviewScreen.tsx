import { useT } from "@mosaic/sdk/frontend";
import { CarFrame } from "../common/CarFrame.tsx";
import { chooseCar } from "../common/use-chosen-car.ts";
import { OverviewBoard } from "./OverviewBoard.tsx";
import { OverviewHead } from "./OverviewHead.tsx";

/** The screen at `/m/car`: where the car stands and what is next */
export function OverviewScreen() {
  const t = useT();
  return (
    <CarFrame
      title={t("screen.title")}
      head={(car, cars) => <OverviewHead car={car} cars={cars} onChoose={chooseCar} />}
    >
      {(car) => <OverviewBoard key={car.id} car={car} />}
    </CarFrame>
  );
}
