import { useT } from "@mosaic/sdk/frontend";
import { BigField } from "@mosaic/ui/components/big-field";
import { today } from "./draft.ts";
import type { RecordFormProps } from "./form-props.ts";

export function DateField({ draft, set }: RecordFormProps) {
  const t = useT();
  return (
    <BigField
      label={t("form.date")}
      type="date"
      max={today()}
      value={draft.date}
      onChange={(date) => set({ date })}
    />
  );
}
