import { useT } from "@mosaic/sdk/frontend";
import { CarFrame } from "../common/CarFrame.tsx";
import { ServiceBoard } from "./ServiceBoard.tsx";

/** The screen at `/m/car/service`: the maintenance to come */
export function ServiceScreen() {
  const t = useT();
  return (
    <CarFrame title={t("service.title")} subtitle={t("service.subtitle")}>
      {(car) => <ServiceBoard key={car.id} car={car.id} archived={car.archived} />}
    </CarFrame>
  );
}
