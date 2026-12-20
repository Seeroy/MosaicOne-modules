import { useT } from "@mosaic/sdk/frontend";
import { CarFrame } from "../common/CarFrame.tsx";
import { StatsBoard } from "./StatsBoard.tsx";

/** The screen at `/m/car/stats` */
export function StatsScreen() {
  const t = useT();
  return (
    <CarFrame title={t("stats.title")} subtitle={t("stats.subtitle")}>
      {(car) => <StatsBoard key={car.id} car={car.id} />}
    </CarFrame>
  );
}
