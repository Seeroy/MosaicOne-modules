import { useLocale, useT } from "@mosaic/sdk/frontend";
import { BigField } from "@mosaic/ui/components/big-field";
import { FieldGroup } from "@mosaic/ui/components/field-group";
import { number } from "../common/format.ts";
import { currencySign } from "./currency.ts";
import { DateField } from "./DateField.tsx";
import { Extras } from "./Extras.tsx";
import type { RecordFormProps } from "./form-props.ts";
import { ItemsEditor } from "./ItemsEditor.tsx";
import { useComplaint } from "./use-complaint.ts";

export function RepairForm(props: RecordFormProps) {
  const { draft, set, car, items, setItems, fresh } = props;
  const t = useT();
  const locale = useLocale();
  const complaint = useComplaint(props);
  const sign = currencySign(car?.currency ?? "RUB", locale);
  const last = car?.odometer ?? null;
  return (
    <>
      <FieldGroup>
        <BigField
          label={t("form.work")}
          placeholder={t("form.workHint")}
          maxLength={200}
          required
          autoFocus={fresh}
          value={draft.title}
          error={complaint("title")}
          onChange={(title) => set({ title })}
        />
        <DateField {...props} />
        <BigField
          label={t("form.odometer")}
          inputMode="numeric"
          unit={t("form.km")}
          placeholder={last === null ? t("form.optional") : number(last, locale)}
          value={draft.odometer}
          error={complaint("odometer")}
          onChange={(odometer) => set({ odometer })}
        />
        <BigField
          label={t("form.service")}
          placeholder={t("form.serviceHint")}
          maxLength={200}
          value={draft.place}
          onChange={(place) => set({ place })}
        />
      </FieldGroup>
      <ItemsEditor items={items} onChange={setItems} sign={sign} />
      <FieldGroup>
        <BigField
          label={t("form.paid")}
          inputMode="decimal"
          unit={sign}
          placeholder="0"
          required
          value={draft.cost}
          error={complaint("cost")}
          onChange={(cost) => set({ cost })}
        />
      </FieldGroup>
      {fresh && <p className="text-meta px-1 text-xs">{t("form.photoHint")}</p>}
      <Extras {...props} fields={["note"]} />
    </>
  );
}
