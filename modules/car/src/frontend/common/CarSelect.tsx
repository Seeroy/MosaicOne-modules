import { useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Car } from "@phosphor-icons/react";
import type { CarView } from "../../shared/contract.ts";

export function CarSelect({
  cars,
  value,
  onChange,
}: {
  cars: readonly CarView[];
  value: string;
  onChange: (id: string) => void;
}) {
  const t = useT();
  return (
    <SelectField
      aria-label={t("fields.car")}
      icon={Car}
      className="w-56"
      value={value}
      onValueChange={onChange}
      options={cars.map((car) => ({
        value: car.id,
        label: car.archived ? `${car.name} (${t("car.archived")})` : car.name,
      }))}
    />
  );
}
