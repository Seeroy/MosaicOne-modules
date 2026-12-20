import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { CheckCircle } from "@phosphor-icons/react";
import type { CarView } from "../../shared/contract.ts";
import { useCarAction } from "../api/use-car-action.ts";
import { CarPhoto } from "./CarPhoto.tsx";

/** what is done to a car right under its face: make it the current one, give it a photo */
export function CarButtons({ car }: { car: CarView }) {
  const t = useT();
  const { act, busy } = useCarAction();
  if (car.archived) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {!car.isCurrent && (
        <Button
          variant="primary"
          className="h-12 flex-1"
          disabled={busy}
          onClick={() => void act("car.select", { car: car.id })}
        >
          <CheckCircle weight="bold" aria-hidden="true" />
          {t("car.select")}
        </Button>
      )}
      <CarPhoto car={car.id} />
    </div>
  );
}
