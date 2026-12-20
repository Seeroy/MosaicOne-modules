import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { TireSetView } from "../../shared/contract.ts";
import { TireSetInput } from "../../shared/input.ts";
import { useCarAction } from "../api/use-car-action.ts";
import { useSave } from "../api/use-save.ts";
import { FormDialog } from "../common/FormDialog.tsx";
import type { FieldValues } from "../forms/specs.ts";
import { bodyOf, changesOf, valuesFrom } from "../forms/values.ts";
import { MOUNTED_FIELD, SET_FIELDS } from "./tire-fields.ts";

export function SetDialog({
  car,
  set,
  onClose,
}: {
  car: string;
  set: TireSetView | undefined;
  onClose: () => void;
}) {
  const t = useT();
  const save = useSave("/tireset");
  const { act, busy } = useCarAction();
  const mounted = set?.status === "mounted";
  const specs = mounted ? SET_FIELDS.toSpliced(1, 0, MOUNTED_FIELD) : SET_FIELDS;
  const [base] = useState(() =>
    set
      ? valuesFrom(
          set,
          specs.map((spec) => spec.name),
        )
      : {},
  );
  const inputOf = (values: FieldValues) => {
    if (!set) return { ...bodyOf(values), car };
    // a day cannot be emptied: the set stays on the car since the day it was put on
    const { mountedOn, ...rest } = changesOf(base, values);
    return { ...rest, ...(typeof mountedOn === "string" && { mountedOn }), id: set.id };
  };
  const retired = set?.status === "retired";
  const remove = async (id: string): Promise<void> => {
    if (await act("car.remove_tire_set", { id })) onClose();
  };
  return (
    <FormDialog
      title={set ? t("tires.one") : t("tires.new")}
      specs={specs}
      initial={base}
      saving={save.isPending}
      error={save.error}
      valid={(values) =>
        TireSetInput.safeParse(inputOf(values)).success && values["season"] !== undefined
      }
      onSave={(values) => save.mutate(inputOf(values), { onSuccess: onClose })}
      onClose={onClose}
      actions={
        set && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("delete")}
            disabled={busy}
            onClick={() => void remove(set.id)}
          >
            <Trash />
          </Button>
        )
      }
    >
      {set && (
        <Button
          variant="outline"
          className="self-start"
          disabled={save.isPending}
          onClick={() =>
            save.mutate(
              { id: set.id, ...(retired ? { restore: true } : { retire: "worn" }) },
              { onSuccess: onClose },
            )
          }
        >
          {t(retired ? "tires.restore" : "tires.retire")}
        </Button>
      )}
    </FormDialog>
  );
}
