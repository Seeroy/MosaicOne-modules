import { useLocale, useT } from "@mosaic/sdk/frontend";
import { NumberPlate } from "@mosaic/ui/components/number-plate";
import { Badge } from "@mosaic/ui/components/ui/badge";
import { Card } from "@mosaic/ui/components/ui/card";
import { Car, CheckCircle } from "@phosphor-icons/react";
import type { CarView } from "../../shared/contract.ts";
import { dayText, number } from "../common/format.ts";

export function CarCard({ car, onOpen }: { car: CarView; onOpen: (id: string) => void }) {
  const t = useT();
  const locale = useLocale();
  const about = [
    car.year === null ? "" : String(car.year),
    car.soldOn
      ? t("car.soldOn", { day: dayText(car.soldOn, locale) })
      : car.odometer === null
        ? ""
        : t("units.km", { n: number(car.odometer, locale) }),
  ].filter(Boolean);
  return (
    <Card className="overflow-hidden p-0">
      <button
        type="button"
        onClick={() => onOpen(car.id)}
        className="focus-visible:ring-ring flex cursor-pointer flex-col text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
      >
        <span className="relative flex h-[150px] w-full">
          {car.photo ? (
            <img src={car.photo} alt="" className="size-full object-cover" />
          ) : (
            <span className="bg-track text-meta grid size-full place-items-center">
              <Car weight="duotone" className="size-20" aria-hidden="true" />
            </span>
          )}
          <span className="absolute top-3 left-3 flex gap-2">
            {car.isCurrent && (
              <Badge>
                <CheckCircle weight="fill" aria-hidden="true" />
                {t("car.current")}
              </Badge>
            )}
            {car.archived && (
              <Badge variant="outline" className="bg-surface-solid">
                {t(car.soldOn ? "car.sold" : "car.archived")}
              </Badge>
            )}
          </span>
        </span>
        <span className="flex items-center gap-3 p-4">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[17px] font-semibold">{car.name}</span>
            <span className="text-muted-foreground truncate text-[13px] tabular-nums">
              {about.join(", ")}
            </span>
          </span>
          {car.plate && <NumberPlate value={car.plate} size="sm" className="shrink-0" />}
        </span>
      </button>
    </Card>
  );
}
