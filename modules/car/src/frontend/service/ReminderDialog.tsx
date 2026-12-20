import { useLocale, useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { ReminderView } from "../../shared/contract.ts";
import { ReminderInput } from "../../shared/input.ts";
import { useCarData } from "../api/use-car.ts";
import { useSave } from "../api/use-save.ts";
import { number } from "../common/format.ts";
import { FormDialog } from "../common/FormDialog.tsx";
import type { FieldValues } from "../forms/specs.ts";
import { bodyOf, changesOf, valuesFrom } from "../forms/values.ts";
import { REMINDER_CHANGE_FIELDS, REMINDER_FIELDS } from "./reminder-fields.ts";

const complete = (values: FieldValues) =>
  Boolean(values["title"]) && Boolean(values["intervalKm"] || values["intervalMonths"]);

export function ReminderDialog({
  car,
  reminder,
  onClose,
}: {
  car: string;
  reminder?: ReminderView;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const odometer = useCarData(car).data?.car.odometer;
  const save = useSave("/reminder");
  const specs = reminder ? REMINDER_CHANGE_FIELDS : REMINDER_FIELDS;
  const [base] = useState(() =>
    reminder
      ? valuesFrom(
          reminder,
          specs.map((spec) => spec.name),
        )
      : {},
  );
  const inputOf = (values: FieldValues) =>
    reminder ? { ...changesOf(base, values), id: reminder.id } : { ...bodyOf(values), car };
  return (
    <FormDialog
      title={t(reminder ? "service.change" : "service.add")}
      {...(!reminder && { submit: t("service.create") })}
      specs={specs}
      initial={base}
      saving={save.isPending}
      error={save.error}
      valid={(values) => complete(values) && ReminderInput.safeParse(inputOf(values)).success}
      onSave={(values) => save.mutate(inputOf(values), { onSuccess: onClose })}
      onClose={onClose}
    >
      <p className="text-meta px-1 text-xs">
        {!reminder && odometer !== undefined && odometer !== null
          ? t("service.startsAt", { km: number(odometer, locale) })
          : t("service.formHint")}
      </p>
    </FormDialog>
  );
}
