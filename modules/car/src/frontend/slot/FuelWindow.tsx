import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Dialog, DialogContent, DialogTitle } from "@mosaic/ui/components/ui/dialog";
import { useEffect } from "react";
import { useGarage } from "../api/use-car.ts";
import { FailedDialog } from "../common/FailedDialog.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { useChosenCar } from "../common/use-chosen-car.ts";
import { NewRecordDialog } from "../journal/NewRecordDialog.tsx";

/** the form of a fill-up of the chosen car, an empty garage leads to adding one */
export function FuelWindow({ onClose }: { onClose: () => void }) {
  const t = useT();
  const navigate = useNavigate();
  const garage = useGarage();
  const car = useChosenCar(garage.data?.cars.filter((item) => !item.archived) ?? []);
  const empty = garage.data !== undefined && car === undefined;
  useEffect(() => {
    if (empty) navigate("/m/car/cars");
  }, [empty, navigate]);
  if (car) return <NewRecordDialog type="fuel" car={car.id} onClose={onClose} />;
  if (garage.isError) {
    return (
      <FailedDialog error={garage.error} onRetry={() => void garage.refetch()} onClose={onClose} />
    );
  }
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogTitle>{t("view.fuel")}</DialogTitle>
        <Skeleton label={t("loading")} />
      </DialogContent>
    </Dialog>
  );
}
