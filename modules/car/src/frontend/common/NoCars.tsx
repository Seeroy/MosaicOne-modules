import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Car } from "@phosphor-icons/react";
import { EmptyNote } from "./EmptyNote.tsx";

/** an empty garage: the way to it, or in the garage itself the form of a car */
export function NoCars({ onAdd }: { onAdd?: () => void }) {
  const t = useT();
  const navigate = useNavigate();
  return (
    <EmptyNote
      icon={Car}
      title={t("garage.empty")}
      text={t("garage.emptyText")}
      action={
        <Button variant="primary" onClick={onAdd ?? (() => navigate("/m/car/cars"))}>
          {t("garage.add")}
        </Button>
      }
    />
  );
}
