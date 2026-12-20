import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { Button } from "@mosaic/ui/components/ui/button";
import { Bell, CaretDown, Car } from "@phosphor-icons/react";
import { useState } from "react";
import type { CarView } from "../../shared/contract.ts";
import { AddSheet } from "../add/AddSheet.tsx";
import { number } from "../common/format.ts";
import { CarSheet } from "./CarSheet.tsx";

/** whose screen this is: the car with a way to another one, its reminders and the button of adding */
export function OverviewHead({
  car,
  cars,
  onChoose,
}: {
  car: CarView;
  cars: readonly CarView[];
  onChoose: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const specs = [
    car.year === null ? "" : String(car.year),
    car.engineVolume === null ? "" : t("units.liters", { n: number(car.engineVolume, locale, 1) }),
    car.powerHp === null ? "" : t("units.hp", { n: number(car.powerHp, locale) }),
  ].filter(Boolean);
  return (
    <header className="flex items-center gap-2">
      <h1 className="flex min-w-0 flex-1">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="rounded-control focus-visible:ring-ring flex min-w-0 cursor-pointer items-center gap-3 text-left outline-none focus-visible:ring-2"
        >
          {car.photo ? (
            <img src={car.photo} alt="" className="size-11 shrink-0 rounded-[14px] object-cover" />
          ) : (
            <IconTile icon={Car} tone="muted" size="lg" />
          )}
          <span className="flex min-w-0 flex-col">
            <span className="flex items-center gap-1.5 text-xl leading-tight font-semibold tracking-tight">
              <span className="truncate">{car.name}</span>
              <CaretDown weight="bold" className="text-meta size-3.5 shrink-0" aria-hidden="true" />
            </span>
            {specs.length > 0 && (
              <span className="text-muted-foreground truncate text-[13px] font-normal">
                {specs.join(", ")}
              </span>
            )}
          </span>
        </button>
      </h1>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("service.title")}
        onClick={() => navigate("/m/car/service")}
      >
        <Bell weight="duotone" />
      </Button>
      {!car.archived && <AddSheet car={car} compact />}
      {open && (
        <CarSheet cars={cars} current={car.id} onChoose={onChoose} onClose={() => setOpen(false)} />
      )}
    </header>
  );
}
