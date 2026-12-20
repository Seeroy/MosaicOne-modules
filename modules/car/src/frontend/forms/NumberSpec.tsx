import { BigField } from "@mosaic/ui/components/big-field";
import { type ComponentProps, useState } from "react";
import { numberOf, typed } from "../record/draft.ts";
import type { FieldValues } from "./specs.ts";

type Value = FieldValues[string];

/** a number keeps what was typed, so that a comma may be followed by its digits */
export function NumberSpec({
  value,
  onChange,
  ...field
}: Omit<ComponentProps<typeof BigField>, "value" | "onChange"> & {
  value: Value;
  onChange: (value: Value) => void;
}) {
  const [text, setText] = useState(() => (typeof value === "number" ? typed(value) : ""));
  return (
    <BigField
      {...field}
      inputMode="decimal"
      value={text}
      onChange={(next) => {
        setText(next);
        const read = numberOf(next);
        // what is not a number stays text, and the schema refuses it
        onChange(read === null ? undefined : Number.isNaN(read) ? next : read);
      }}
    />
  );
}
