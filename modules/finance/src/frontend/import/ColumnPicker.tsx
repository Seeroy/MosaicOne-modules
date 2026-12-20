import { useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { useState } from "react";
import type { ColumnMapping } from "../../shared/input.ts";
import { Field } from "../common/Field.tsx";
import { SampleTable } from "./SampleTable.tsx";

const NONE = "none";
const ROLES = ["date", "amount", "debit", "credit", "description"] as const;
type Role = (typeof ROLES)[number];

/** For a file whose headings say nothing to the package: the owner points at the columns */
export function ColumnPicker({
  sample,
  reading,
  onRead,
}: {
  sample: string[][];
  reading: boolean;
  onRead: (mapping: ColumnMapping) => void;
}) {
  const t = useT();
  const [chosen, setChosen] = useState<Partial<Record<Role, number>>>({});
  const width = Math.max(0, ...sample.map((row) => row.length));
  const headed = sample[0] ?? [];
  const options = [
    { value: NONE, label: t("import.noColumn") },
    ...Array.from({ length: width }, (_, index) => ({
      value: String(index),
      label: `${index + 1}. ${headed[index] ?? ""}`,
    })),
  ];
  const { date, amount, debit, credit, description } = chosen;
  const ready = date !== undefined && (amount ?? debit ?? credit) !== undefined;
  const read = (): void => {
    if (date === undefined) return;
    onRead({
      headerRow: 0,
      date,
      ...(amount !== undefined && { amount }),
      ...(debit !== undefined && { debit }),
      ...(credit !== undefined && { credit }),
      ...(description !== undefined && { description }),
    });
  };
  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="text-sm font-medium">
        {t("import.columns")}
      </p>
      <SampleTable sample={sample} />
      <div className="flex flex-wrap gap-3">
        {ROLES.map((role) => (
          <Field key={role} label={t(`import.column.${role}`)}>
            {(id) => (
              <SelectField
                id={id}
                options={options}
                value={chosen[role] === undefined ? NONE : String(chosen[role])}
                onValueChange={(value) => {
                  const { [role]: _, ...rest } = chosen;
                  setChosen(value === NONE ? rest : { ...rest, [role]: Number(value) });
                }}
              />
            )}
          </Field>
        ))}
      </div>
      <Button
        variant="primary"
        className="self-start"
        loading={reading}
        disabled={!ready}
        onClick={read}
      >
        {t("import.read")}
      </Button>
    </div>
  );
}
