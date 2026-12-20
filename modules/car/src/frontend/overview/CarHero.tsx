import { useLocale, useT } from "@mosaic/sdk/frontend";
import { NumberPlate } from "@mosaic/ui/components/number-plate";
import { PhotoHero } from "@mosaic/ui/components/photo-hero";
import { RollingNumber } from "@mosaic/ui/components/rolling-number";
import { Car } from "@phosphor-icons/react";
import type { CarView } from "../../shared/contract.ts";
import type { OverviewData } from "../../shared/screens-contract.ts";
import { number } from "../common/format.ts";
import { OsagoChip } from "./OsagoChip.tsx";

/** the face of a car: its photo, the odometer in large figures, the plate and how long OSAGO runs */
export function CarHero({
  car,
  eyebrow,
  osago,
  onOsago,
}: {
  car: CarView;
  eyebrow: string;
  osago: OverviewData["osago"];
  onOsago: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <PhotoHero
      src={car.photo ?? undefined}
      eyebrow={eyebrow || undefined}
      title={
        car.odometer === null ? (
          car.name
        ) : (
          <span className="text-4xl leading-none tracking-tight tabular-nums sm:text-5xl">
            <RollingNumber
              value={car.odometer}
              format={(value) => t("units.km", { n: number(value, locale) })}
            />
          </span>
        )
      }
      actions={osago && <OsagoChip osago={osago} onClick={onOsago} />}
      placeholder={<Car weight="duotone" className="size-20" />}
    >
      {car.plate && <NumberPlate value={car.plate} size="sm" className="self-end" />}
    </PhotoHero>
  );
}
