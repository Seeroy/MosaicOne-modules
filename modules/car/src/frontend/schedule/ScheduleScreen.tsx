import { useT } from "@mosaic/sdk/frontend";
import { CarFrame } from "../common/CarFrame.tsx";
import { ScheduleBoard } from "./ScheduleBoard.tsx";

/** The screen at `/m/car/schedule`: the maintenance schedule of a car */
export function ScheduleScreen() {
  const t = useT();
  return (
    <CarFrame title={t("schedule.title")} subtitle={t("schedule.subtitle")}>
      {(car) => <ScheduleBoard key={car.id} car={car.id} archived={car.archived} />}
    </CarFrame>
  );
}
