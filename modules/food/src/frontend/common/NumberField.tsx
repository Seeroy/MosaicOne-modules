import { Input } from "@mosaic/ui/components/ui/input";
import { Field } from "./Field.tsx";

export function NumberField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string | undefined;
}) {
  return (
    <Field label={label}>
      {(id) => (
        <Input
          id={id}
          inputMode="decimal"
          className="font-mono tabular-nums"
          value={value}
          {...(placeholder !== undefined && { placeholder })}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}
