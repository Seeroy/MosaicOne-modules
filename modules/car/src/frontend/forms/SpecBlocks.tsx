import { FieldGroup } from "@mosaic/ui/components/field-group";
import { FieldPair } from "@mosaic/ui/components/field-pair";
import { blocksOf } from "./blocks.ts";
import { ChoiceSpec } from "./ChoiceSpec.tsx";
import { SpecField } from "./SpecField.tsx";
import type { FieldSpec, FieldValues } from "./specs.ts";

export function SpecBlocks({
  specs,
  values,
  currency,
  onChange,
}: {
  specs: readonly FieldSpec[];
  values: FieldValues;
  currency: string;
  onChange: (name: string, value: FieldValues[string]) => void;
}) {
  const field = (spec: FieldSpec) => (
    <SpecField
      key={spec.name}
      spec={spec}
      value={values[spec.name]}
      currency={currency}
      onChange={(value) => onChange(spec.name, value)}
    />
  );
  return blocksOf(specs).map((block) =>
    block.kind === "choice" ? (
      <ChoiceSpec
        key={block.spec.name}
        spec={block.spec}
        value={values[block.spec.name]}
        onChange={(value) => onChange(block.spec.name, value)}
      />
    ) : (
      <FieldGroup key={block.key}>
        {block.rows.map((row) =>
          row.length === 1 ? (
            row.map(field)
          ) : (
            <FieldPair key={row[0]?.name}>{row.map(field)}</FieldPair>
          ),
        )}
      </FieldGroup>
    ),
  );
}
