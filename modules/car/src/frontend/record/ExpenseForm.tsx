import { useLocale, useT } from "@mosaic/sdk/frontend";
import { BigField } from "@mosaic/ui/components/big-field";
import { ChipRail } from "@mosaic/ui/components/chip-rail";
import { FieldGroup } from "@mosaic/ui/components/field-group";
import { EXPENSE_CATEGORIES } from "../../shared/kinds.ts";
import { CATEGORY_ICONS } from "./category-icons.ts";
import { currencySign } from "./currency.ts";
import { DateField } from "./DateField.tsx";
import { Extras } from "./Extras.tsx";
import type { RecordFormProps } from "./form-props.ts";
import { useComplaint } from "./use-complaint.ts";

export function ExpenseForm(props: RecordFormProps) {
  const { draft, set, car, fresh } = props;
  const t = useT();
  const locale = useLocale();
  const complaint = useComplaint(props);
  return (
    <>
      <ChipRail
        label={t("fields.category")}
        options={EXPENSE_CATEGORIES.map((value) => ({
          value,
          label: t(`categories.${value}`),
          icon: CATEGORY_ICONS[value],
        }))}
        value={draft.category}
        onChange={(category) => category && set({ category })}
      />
      <FieldGroup>
        <BigField
          label={t("form.cost")}
          inputMode="decimal"
          unit={currencySign(car?.currency ?? "RUB", locale)}
          placeholder="0"
          required
          autoFocus={fresh}
          value={draft.cost}
          error={complaint("cost")}
          onChange={(cost) => set({ cost })}
        />
        <DateField {...props} />
        <BigField
          label={t("form.description")}
          placeholder={t(`categories.${draft.category}`)}
          maxLength={200}
          value={draft.title}
          onChange={(title) => set({ title })}
        />
        <BigField
          label={t("form.where")}
          placeholder={t("form.optional")}
          maxLength={200}
          value={draft.place}
          onChange={(place) => set({ place })}
        />
      </FieldGroup>
      <Extras {...props} fields={["odometer", "note"]} />
    </>
  );
}
