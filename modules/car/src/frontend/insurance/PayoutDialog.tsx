import { useT } from "@mosaic/sdk/frontend";
import { PayoutInput } from "../../shared/insurance-input.ts";
import { useCarData } from "../api/use-car.ts";
import { useSave } from "../api/use-save.ts";
import { FormDialog } from "../common/FormDialog.tsx";
import type { FieldValues } from "../forms/specs.ts";
import { bodyOf } from "../forms/values.ts";
import { payoutFields } from "./policy-fields.ts";

export function PayoutDialog({
  car,
  drivers,
  onClose,
}: {
  car: string;
  drivers: readonly string[];
  onClose: () => void;
}) {
  const t = useT();
  const currency = useCarData(car).data?.car.currency;
  const save = useSave("/payout");
  const inputOf = (values: FieldValues) => ({ ...bodyOf(values), car });
  return (
    <FormDialog
      title={t("insurance.addPayout")}
      currency={currency ?? "RUB"}
      specs={payoutFields(drivers)}
      initial={{ atFault: true }}
      saving={save.isPending}
      error={save.error}
      valid={(values) => PayoutInput.safeParse(inputOf(values)).success}
      onSave={(values) => save.mutate(inputOf(values), { onSuccess: onClose })}
      onClose={onClose}
    />
  );
}
