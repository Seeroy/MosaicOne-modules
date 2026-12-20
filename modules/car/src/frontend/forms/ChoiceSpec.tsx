import { useT } from "@mosaic/sdk/frontend";
import { ChipRail } from "@mosaic/ui/components/chip-rail";
import type { FieldSpec, FieldValues } from "./specs.ts";

export function ChoiceSpec({
  spec,
  value,
  onChange,
}: {
  spec: FieldSpec;
  value: FieldValues[string];
  onChange: (value: FieldValues[string]) => void;
}) {
  const t = useT();
  const label = t(`fields.${spec.name}`);
  const options =
    spec.choices ??
    (spec.options ?? []).map((option) => ({ value: option, label: t(`${spec.words}.${option}`) }));
  return (
    <div className="flex shrink-0 flex-col gap-1.5">
      <span className="text-muted-foreground px-1 text-xs font-medium">{label}</span>
      <ChipRail
        label={label}
        wrap
        clearable={!spec.required}
        options={options}
        value={typeof value === "string" ? value : null}
        onChange={(next) => onChange(next ?? undefined)}
      />
    </div>
  );
}
