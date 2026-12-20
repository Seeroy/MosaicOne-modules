import { useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { TireSetView } from "../../shared/contract.ts";
import { WheelInput } from "../../shared/input.ts";
import type { WheelPosition } from "../../shared/kinds.ts";
import { useSave } from "../api/use-save.ts";
import { FormDialog } from "../common/FormDialog.tsx";
import type { FieldValues } from "../forms/specs.ts";
import { changesOf, valuesFrom } from "../forms/values.ts";
import { WHEEL_FIELDS } from "./tire-fields.ts";

export function WheelDialog({
  setId,
  position,
  wheel,
  onClose,
}: {
  setId: string;
  position: WheelPosition;
  wheel: TireSetView["wheels"][number] | undefined;
  onClose: () => void;
}) {
  const t = useT();
  const save = useSave("/wheel");
  const [base] = useState(() =>
    valuesFrom(
      wheel ?? {},
      WHEEL_FIELDS.map((spec) => spec.name),
    ),
  );
  const inputOf = (values: FieldValues) => ({ ...changesOf(base, values), setId, position });
  return (
    <FormDialog
      title={t(`wheelPositions.${position}`)}
      specs={WHEEL_FIELDS}
      initial={base}
      saving={save.isPending}
      error={save.error}
      valid={(values) => WheelInput.safeParse(inputOf(values)).success}
      onSave={(values) => save.mutate(inputOf(values), { onSuccess: onClose })}
      onClose={onClose}
    />
  );
}
