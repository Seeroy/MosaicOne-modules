import { useT } from "@mosaic/sdk/frontend";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import { FormSheet } from "@mosaic/ui/components/form-sheet";
import { type ReactNode, useState } from "react";
import { SpecBlocks } from "../forms/SpecBlocks.tsx";
import type { FieldSpec, FieldValues } from "../forms/specs.ts";
import { Problem } from "./Problem.tsx";

/** A short form over one thing: its fields, one button that saves and whatever the thing adds below */
export function FormDialog({
  title,
  submit,
  specs,
  initial,
  currency = "RUB",
  changed = false,
  saving,
  error,
  actions,
  lead,
  children,
  valid,
  onSave,
  onClose,
}: {
  title: string;
  /** the word on the button, "save" when left out */
  submit?: string;
  specs: readonly FieldSpec[];
  initial: FieldValues;
  currency?: string;
  /** something besides the fields was changed */
  changed?: boolean;
  saving: boolean;
  error: unknown;
  actions?: ReactNode;
  /** what stands above the fields */
  lead?: ReactNode;
  children?: ReactNode;
  valid: (values: FieldValues) => boolean;
  onSave: (values: FieldValues) => void;
  onClose: () => void;
}) {
  const t = useT();
  const [values, setValues] = useState(initial);
  const dirty = changed || JSON.stringify(values) !== JSON.stringify(initial);
  const set = (name: string, value: FieldValues[string]): void =>
    setValues((current) => ({ ...current, [name]: value }));
  const open = specs.filter((spec) => !spec.fold);
  const folded = specs.filter((spec) => spec.fold);
  const filled = folded.some((spec) => initial[spec.name] !== undefined);
  return (
    <FormSheet
      title={title}
      onClose={onClose}
      dirty={dirty}
      headerActions={actions}
      action={{
        label: submit ?? t("record.save"),
        run: () => onSave(values),
        loading: saving,
        disabled: !dirty || !valid(values),
      }}
    >
      {lead}
      <SpecBlocks specs={open} values={values} currency={currency} onChange={set} />
      {folded.length > 0 && (
        <Disclosure title={t("form.more")} defaultOpen={filled} className="shrink-0 px-1">
          <div className="flex flex-col gap-3">
            <SpecBlocks specs={folded} values={values} currency={currency} onChange={set} />
          </div>
        </Disclosure>
      )}
      {error !== null && <Problem error={error} />}
      {children}
    </FormSheet>
  );
}
