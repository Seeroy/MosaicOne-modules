import { useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { PolicyView } from "../../shared/insurance-contract.ts";
import { PolicyFields } from "../../shared/insurance-input.ts";
import type { PolicyKind } from "../../shared/kinds.ts";
import { useCarData } from "../api/use-car.ts";
import { useSave } from "../api/use-save.ts";
import { FormDialog } from "../common/FormDialog.tsx";
import type { FieldValues } from "../forms/specs.ts";
import { bodyOf, changesOf, valuesFrom } from "../forms/values.ts";
import { DriverPicker } from "./DriverPicker.tsx";
import { POLICY_FIELDS } from "./policy-fields.ts";

/** a new policy of a car, or a change of one it has */
export function PolicyDialog({
  car,
  kind,
  policy,
  drivers,
  onClose,
}: {
  car: string;
  kind: PolicyKind;
  policy?: PolicyView;
  drivers: readonly string[];
  onClose: () => void;
}) {
  const t = useT();
  const currency = useCarData(car).data?.car.currency;
  const save = useSave("/policy");
  const specs = POLICY_FIELDS[kind];
  const [base] = useState(() =>
    policy
      ? valuesFrom(
          policy,
          specs.map((spec) => spec.name),
        )
      : {},
  );
  const [named, setNamed] = useState<readonly string[] | null>(null);
  const inputOf = (values: FieldValues) => ({
    ...(policy ? { ...changesOf(base, values), id: policy.id } : { ...bodyOf(values), car }),
    kind,
    ...(named && { drivers: named.map((name) => ({ name })) }),
  });
  return (
    <FormDialog
      title={t(`policyKinds.${kind}`)}
      currency={currency ?? "RUB"}
      specs={specs}
      initial={base}
      changed={named !== null}
      saving={save.isPending}
      error={save.error}
      valid={(values) =>
        (policy !== undefined || Boolean(values["startsOn"])) &&
        PolicyFields.safeParse(inputOf(values)).success
      }
      onSave={(values) => save.mutate(inputOf(values), { onSuccess: onClose })}
      onClose={onClose}
    >
      {kind === "osago" && drivers.length > 0 && (
        <DriverPicker
          drivers={drivers}
          picked={named ?? policy?.drivers ?? []}
          onChange={setNamed}
        />
      )}
    </FormDialog>
  );
}
