import { useLocale, useT } from "@mosaic/sdk/frontend";
import { BigField } from "@mosaic/ui/components/big-field";
import { SwitchLine } from "@mosaic/ui/components/switch-line";
import { currencySign } from "../record/currency.ts";
import { NumberSpec } from "./NumberSpec.tsx";
import type { FieldSpec, FieldValues } from "./specs.ts";
import { MONEY_FIELDS, UNIT_KEYS } from "./units.ts";

export function SpecField({
  spec,
  value,
  currency,
  onChange,
}: {
  spec: FieldSpec;
  value: FieldValues[string];
  currency: string;
  onChange: (value: FieldValues[string]) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const unit = UNIT_KEYS[spec.name];
  // a label that names its unit loses it, the unit stands beside the value
  const label = t(`fields.${spec.name}`).replace(
    unit || MONEY_FIELDS.has(spec.name) ? /,.*$/ : "",
    "",
  );
  if (spec.kind === "boolean") {
    return <SwitchLine title={label} checked={value === true} onChange={onChange} />;
  }
  const shared = {
    label,
    required: spec.required ?? false,
    ...(unit && { unit: t(unit) }),
    ...(MONEY_FIELDS.has(spec.name) && { unit: currencySign(currency, locale) }),
  };
  if (spec.kind === "number") return <NumberSpec {...shared} value={value} onChange={onChange} />;
  return (
    <BigField
      {...shared}
      type={spec.kind === "date" ? "date" : spec.kind === "datetime" ? "datetime-local" : "text"}
      multiline={spec.kind === "textarea"}
      value={typeof value === "string" ? value : ""}
      onChange={(next) => onChange(next === "" ? undefined : next)}
    />
  );
}
