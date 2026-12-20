import { useLocale, useT } from "@mosaic/sdk/frontend";
import { BigField } from "@mosaic/ui/components/big-field";
import { ChipRail } from "@mosaic/ui/components/chip-rail";
import { FieldGroup } from "@mosaic/ui/components/field-group";
import { FieldPair } from "@mosaic/ui/components/field-pair";
import { NoteBox } from "@mosaic/ui/components/note-box";
import { SwitchLine } from "@mosaic/ui/components/switch-line";
import { number } from "../common/format.ts";
import { currencySign } from "./currency.ts";
import { DateField } from "./DateField.tsx";
import { Extras } from "./Extras.tsx";
import { FuelAdvice } from "./FuelAdvice.tsx";
import type { RecordFormProps } from "./form-props.ts";
import { useComplaint } from "./use-complaint.ts";

const GRADES = ["ai92", "ai95", "ai98", "ai100", "diesel", "gas"] as const;

export function FuelForm(props: RecordFormProps) {
  const { draft, set, car, fresh } = props;
  const t = useT();
  const locale = useLocale();
  const complaint = useComplaint(props);
  const sign = currencySign(car?.currency ?? "RUB", locale);
  const last = car?.odometer ?? null;
  const names = GRADES.map((key) => t(`grades.${key}`));
  const grades = draft.grade && !names.includes(draft.grade) ? [draft.grade, ...names] : names;
  return (
    <>
      <FieldGroup>
        <DateField {...props} />
        <FieldPair>
          <BigField
            label={t("form.liters")}
            inputMode="decimal"
            unit={t("form.litre")}
            placeholder="45"
            required
            autoFocus={fresh}
            value={draft.liters}
            error={complaint("liters")}
            onChange={(liters) => set({ liters })}
          />
          <BigField
            label={t("form.price")}
            inputMode="decimal"
            unit={sign}
            placeholder={locale === "en" ? "63.10" : "63,10"}
            value={draft.price}
            error={complaint("price")}
            onChange={(price) => set({ price })}
          />
        </FieldPair>
        <BigField
          label={t("form.cost")}
          inputMode="decimal"
          unit={sign}
          placeholder={t("form.counted")}
          value={draft.cost}
          error={complaint("cost")}
          onChange={(cost) => set({ cost })}
        />
        <BigField
          label={t("form.odometer")}
          inputMode="numeric"
          unit={t("form.km")}
          placeholder={last === null ? t("form.odometerHint") : number(last + 400, locale)}
          value={draft.odometer}
          error={complaint("odometer")}
          onChange={(odometer) => set({ odometer })}
        />
      </FieldGroup>
      <ChipRail
        label={t("fields.grade")}
        options={grades.map((name) => ({ value: name, label: name }))}
        value={draft.grade || null}
        clearable
        onChange={(grade) => set({ grade: grade ?? "" })}
      />
      <FieldGroup>
        <BigField
          label={t("form.station")}
          placeholder={t("form.stationHint")}
          maxLength={200}
          value={draft.place}
          onChange={(place) => set({ place })}
        />
      </FieldGroup>
      <FieldGroup>
        <SwitchLine
          title={t("form.fullTank")}
          note={t("form.fullTankNote")}
          checked={draft.fullTank}
          onChange={(fullTank) => set({ fullTank })}
        />
        <SwitchLine
          title={t("form.missed")}
          note={t("form.missedNote")}
          checked={draft.missedPrevious}
          onChange={(missedPrevious) => set({ missedPrevious })}
        />
      </FieldGroup>
      {fresh && car && (
        <NoteBox>
          <FuelAdvice draft={draft} last={last} />
        </NoteBox>
      )}
      <Extras {...props} fields={["onboard", "note"]} />
    </>
  );
}
