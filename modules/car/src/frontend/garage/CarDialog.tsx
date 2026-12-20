import { useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { CarView } from "../../shared/contract.ts";
import { CarChange } from "../../shared/input.ts";
import { useSave } from "../api/use-save.ts";
import { FormDialog } from "../common/FormDialog.tsx";
import type { FieldValues } from "../forms/specs.ts";
import { bodyOf, changesOf, valuesFrom } from "../forms/values.ts";
import { CAR_FIELDS, NEW_CAR_FIELDS } from "./car-fields.ts";

const valuesOf = (car: CarView): FieldValues => ({
  ...valuesFrom(
    car,
    CAR_FIELDS.map((spec) => spec.name),
  ),
  ...(car.initialOdometer > 0 && { odometer: car.initialOdometer }),
});

export function CarDialog({ car, onClose }: { car: CarView | undefined; onClose: () => void }) {
  const t = useT();
  const save = useSave("/car");
  const [base] = useState(() => (car ? valuesOf(car) : {}));
  const inputOf = (values: FieldValues) =>
    car ? { ...changesOf(base, values), car: car.id } : bodyOf(values);
  return (
    <FormDialog
      title={car ? t("car.characteristics") : t("car.new")}
      {...(!car && { submit: t("car.toGarage") })}
      currency={car?.currency ?? "RUB"}
      specs={car ? CAR_FIELDS : NEW_CAR_FIELDS}
      initial={base}
      saving={save.isPending}
      error={save.error}
      valid={(values) => CarChange.safeParse(inputOf(values)).success}
      onSave={(values) => save.mutate(inputOf(values), { onSuccess: onClose })}
      onClose={onClose}
    >
      {!car && <p className="text-meta px-1 text-xs">{t("car.newHint")}</p>}
    </FormDialog>
  );
}
