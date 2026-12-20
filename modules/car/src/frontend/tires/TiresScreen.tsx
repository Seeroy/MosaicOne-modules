import { useT } from "@mosaic/sdk/frontend";
import { CarFrame } from "../common/CarFrame.tsx";
import { SetBoard } from "./SetBoard.tsx";

/** The screen at `/m/car/tires` */
export function TiresScreen() {
  const t = useT();
  return (
    <CarFrame title={t("tires.title")} subtitle={t("tires.subtitle")}>
      {(car) => <SetBoard key={car.id} car={car.id} archived={car.archived} />}
    </CarFrame>
  );
}
