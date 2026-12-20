import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { DriverView } from "../../shared/insurance-contract.ts";
import { DriverInput } from "../../shared/insurance-input.ts";
import { useCarAction } from "../api/use-car-action.ts";
import { useSave } from "../api/use-save.ts";
import { FormDialog } from "../common/FormDialog.tsx";
import type { FieldValues } from "../forms/specs.ts";
import { bodyOf, changesOf, valuesFrom } from "../forms/values.ts";
import { DRIVER_FIELDS } from "./policy-fields.ts";

export function DriverDialog({
  driver,
  onClose,
}: {
  driver: DriverView | undefined;
  onClose: () => void;
}) {
  const t = useT();
  const save = useSave("/driver");
  const { act, busy } = useCarAction();
  const [base] = useState(() =>
    driver
      ? valuesFrom(
          driver,
          DRIVER_FIELDS.map((spec) => spec.name),
        )
      : {},
  );
  const inputOf = (values: FieldValues) =>
    driver ? { ...changesOf(base, values), id: driver.id } : bodyOf(values);
  const remove = async (id: string): Promise<void> => {
    if (await act("car.remove_driver", { id })) onClose();
  };
  return (
    <FormDialog
      title={t("insurance.driver")}
      specs={DRIVER_FIELDS}
      initial={base}
      saving={save.isPending}
      error={save.error}
      valid={(values) => Boolean(values["name"]) && DriverInput.safeParse(inputOf(values)).success}
      onSave={(values) => save.mutate(inputOf(values), { onSuccess: onClose })}
      onClose={onClose}
      actions={
        driver && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("delete")}
            disabled={busy}
            onClick={() => void remove(driver.id)}
          >
            <Trash />
          </Button>
        )
      }
    />
  );
}
