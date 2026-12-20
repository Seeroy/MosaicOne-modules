import { useT } from "@mosaic/sdk/frontend";
import { CarFrame } from "../common/CarFrame.tsx";
import { PaceBoard } from "./PaceBoard.tsx";

/** The screen at `/m/car/pace` */
export function PaceScreen() {
  const t = useT();
  return (
    <CarFrame title={t("pace.title")} subtitle={t("pace.about")}>
      {(car) => <PaceBoard key={car.id} car={car.id} />}
    </CarFrame>
  );
}
