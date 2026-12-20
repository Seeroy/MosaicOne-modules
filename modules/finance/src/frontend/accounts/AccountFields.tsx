import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Input } from "@mosaic/ui/components/ui/input";
import { CURRENCIES, isCurrency, symbolOf } from "../../shared/currencies.ts";
import { ACCOUNT_KINDS } from "../../shared/kinds.ts";
import { ACCOUNT_ICON } from "../common/account-icons.ts";
import { Field } from "../common/Field.tsx";
import type { AccountForm } from "./account-form.ts";
import { SwitchLine } from "./SwitchLine.tsx";

export function AccountFields({
  form,
  used,
  onChange,
}: {
  form: AccountForm;
  /** with operations on it the currency stays */
  used: boolean;
  onChange: (patch: Partial<AccountForm>) => void;
}) {
  const t = useT();
  const kinds = ACCOUNT_KINDS.map((kind) => ({
    value: kind,
    label: t(`accountKind.${kind}`),
    icon: ACCOUNT_ICON[kind],
  }));
  const currencies = CURRENCIES.map((code) => ({
    value: code,
    label: code,
    hint: symbolOf(code),
  }));
  return (
    <>
      <Segmented
        label={t("accounts.kind")}
        options={kinds}
        value={form.kind}
        onChange={(kind) => onChange({ kind })}
      />
      <div className="flex flex-wrap gap-3">
        <Field label={t("accounts.currency")} hint={used ? t("accounts.currencyKept") : undefined}>
          {(id) => (
            <SelectField
              id={id}
              options={currencies}
              value={form.currency}
              disabled={used}
              onValueChange={(code) => isCurrency(code) && onChange({ currency: code })}
            />
          )}
        </Field>
        <Field label={t("accounts.opening")} hint={t("accounts.openingHint")}>
          {(id) => (
            <Input
              id={id}
              value={form.opening}
              inputMode="decimal"
              placeholder="0"
              onChange={(event) => onChange({ opening: event.target.value })}
              className="font-mono"
            />
          )}
        </Field>
      </div>
      <SwitchLine
        label={t("accounts.isDefault")}
        checked={form.isDefault && !form.archived}
        disabled={form.archived}
        onChange={(isDefault) => onChange({ isDefault })}
      />
      <SwitchLine
        label={t("accounts.archive")}
        checked={form.archived}
        onChange={(archived) => onChange({ archived })}
      />
    </>
  );
}
