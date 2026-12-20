import { type ScreenProps, useT } from "@mosaic/sdk/frontend";
import { CarFrame } from "../common/CarFrame.tsx";
import { InsuranceBoard } from "./InsuranceBoard.tsx";
import { OpenPolicy } from "./OpenPolicy.tsx";

/** The screen at `/m/car/insurance`, `/m/car/policies/:id` leads here through the car of the policy */
export function InsuranceScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const policy = params?.["id"];
  if (policy) return <OpenPolicy id={policy} />;
  return (
    <CarFrame title={t("insurance.title")} subtitle={t("insurance.subtitle")}>
      {(car) => <InsuranceBoard key={car.id} car={car.id} archived={car.archived} />}
    </CarFrame>
  );
}
