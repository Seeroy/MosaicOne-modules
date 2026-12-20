import { useLocale, useT } from "@mosaic/sdk/frontend";
import { BigField } from "@mosaic/ui/components/big-field";
import { FieldGroup } from "@mosaic/ui/components/field-group";
import { NoteBox } from "@mosaic/ui/components/note-box";
import { number } from "../common/format.ts";
import { DateField } from "./DateField.tsx";
import { Extras } from "./Extras.tsx";
import type { RecordFormProps } from "./form-props.ts";
import { MileageAdvice } from "./MileageAdvice.tsx";
import { useComplaint } from "./use-complaint.ts";

export function MileageForm(props: RecordFormProps) {
  const { draft, set, car, kmPerDay, fresh } = props;
  const t = useT();
  const locale = useLocale();
  const complaint = useComplaint(props);
  const last = car?.odometer ?? null;
  return (
    <>
      <FieldGroup>
        <DateField {...props} />
        <BigField
          label={t("form.reading")}
          inputMode="numeric"
          unit={t("form.km")}
          placeholder={last === null ? "0" : number(last + 120, locale)}
          required
          autoFocus={fresh}
          value={draft.odometer}
          error={complaint("odometer")}
          onChange={(odometer) => set({ odometer })}
        />
      </FieldGroup>
      {fresh && car && (
        <NoteBox>
          <MileageAdvice draft={draft} last={last} kmPerDay={kmPerDay} />
        </NoteBox>
      )}
      <Extras {...props} fields={["note"]} />
    </>
  );
}
