import { useLocale, useT } from "@mosaic/sdk/frontend";
import { BigField } from "@mosaic/ui/components/big-field";
import { ChipRail } from "@mosaic/ui/components/chip-rail";
import { FieldGroup } from "@mosaic/ui/components/field-group";
import { FieldPair } from "@mosaic/ui/components/field-pair";
import { SEASONS, TIRE_ACTIONS } from "../../shared/kinds.ts";
import { SEASON_ICONS } from "../tires/season-icons.ts";
import { currencySign } from "./currency.ts";
import { DateField } from "./DateField.tsx";
import { Extras } from "./Extras.tsx";
import type { RecordFormProps } from "./form-props.ts";
import { useComplaint } from "./use-complaint.ts";

export function TireWorkForm(props: RecordFormProps) {
  const { draft, set, car } = props;
  const t = useT();
  const locale = useLocale();
  const complaint = useComplaint(props);
  return (
    <>
      <ChipRail
        label={t("fields.action")}
        wrap
        options={TIRE_ACTIONS.map((value) => ({ value, label: t(`tireActions.${value}`) }))}
        value={draft.action}
        onChange={(action) => action && set({ action })}
      />
      <ChipRail
        label={t("fields.season")}
        clearable
        options={SEASONS.map((value) => ({
          value,
          label: t(`seasons.${value}`),
          icon: SEASON_ICONS[value],
        }))}
        value={draft.season}
        onChange={(season) => set({ season })}
      />
      <FieldGroup>
        <DateField {...props} />
        <FieldPair>
          <BigField
            label={t("form.cost")}
            inputMode="decimal"
            unit={currencySign(car?.currency ?? "RUB", locale)}
            placeholder="0"
            value={draft.cost}
            error={complaint("cost")}
            onChange={(cost) => set({ cost })}
          />
          <BigField
            label={t("form.odometer")}
            inputMode="numeric"
            unit={t("form.km")}
            placeholder={t("form.optional")}
            value={draft.odometer}
            error={complaint("odometer")}
            onChange={(odometer) => set({ odometer })}
          />
        </FieldPair>
        <BigField
          label={t("form.service")}
          placeholder={t("form.optional")}
          maxLength={200}
          value={draft.place}
          onChange={(place) => set({ place })}
        />
      </FieldGroup>
      <Extras {...props} fields={["title", "note"]} />
    </>
  );
}
