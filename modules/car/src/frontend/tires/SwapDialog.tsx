import { useLocale, useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { TireSetView } from "../../shared/contract.ts";
import { TireSwapFields } from "../../shared/input.ts";
import { useSave } from "../api/use-save.ts";
import { FormDialog } from "../common/FormDialog.tsx";
import { number } from "../common/format.ts";
import type { FieldValues } from "../forms/specs.ts";
import { bodyOf } from "../forms/values.ts";
import { SetChoice } from "./SetChoice.tsx";
import { NEW_SET_FIELDS, SWAP_FIELDS } from "./tire-fields.ts";

/** puts a set on: one of the garage, or a new one described right here */
export function SwapDialog({
  car,
  currency,
  stored,
  set,
  onClose,
}: {
  car: string;
  currency: string;
  stored: readonly TireSetView[];
  set: TireSetView | undefined;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const save = useSave("/swap");
  const [chosen, setChosen] = useState(set?.id ?? stored[0]?.id ?? null);
  const inputOf = (values: FieldValues) => {
    const typed = bodyOf(values);
    // what was typed about a new set does not follow a stored one
    const kept = chosen
      ? Object.fromEntries(
          Object.entries(typed).filter(([name]) => SWAP_FIELDS.some((spec) => spec.name === name)),
        )
      : typed;
    return { ...kept, car, ...(chosen && { setId: chosen }) };
  };
  return (
    <FormDialog
      title={t("tires.swap")}
      submit={t("tires.swapDo")}
      currency={currency}
      specs={chosen ? SWAP_FIELDS : [...SWAP_FIELDS, ...NEW_SET_FIELDS]}
      initial={{}}
      saving={save.isPending}
      error={save.error}
      lead={
        stored.length > 0 && (
          <SetChoice
            value={chosen}
            onChange={setChosen}
            options={[
              ...stored.map((item) => ({
                id: item.id,
                title: item.title,
                note: t("units.km", { n: number(item.mileage, locale) }),
                season: item.season,
              })),
              { id: null, title: t("tires.newSet"), note: t("tires.newSetNote"), season: null },
            ]}
          />
        )
      }
      valid={(values) =>
        TireSwapFields.safeParse(inputOf(values)).success &&
        values["odometer"] !== undefined &&
        (chosen !== null || values["season"] !== undefined)
      }
      onSave={(values) => save.mutate(inputOf(values), { onSuccess: onClose })}
      onClose={onClose}
    >
      <p className="text-meta px-1 text-xs">{t("tires.swapHint")}</p>
    </FormDialog>
  );
}
