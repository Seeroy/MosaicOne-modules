import { useT } from "@mosaic/sdk/frontend";
import { FormSheet } from "@mosaic/ui/components/form-sheet";
import { useState } from "react";
import { CheckData } from "../../shared/contract.ts";
import type { EntryType, ExpenseCategory } from "../../shared/kinds.ts";
import { useCarData } from "../api/use-car.ts";
import { useAsk, useSave } from "../api/use-save.ts";
import { Problem } from "../common/Problem.tsx";
import { recordOf } from "../record/body.ts";
import { blankDraft } from "../record/draft.ts";
import { type Complaints, complaintsOf } from "../record/errors.ts";
import { gradeFor } from "../record/grade-for.ts";
import { blankItem, itemsOf } from "../record/items.ts";
import { RecordForm } from "../record/RecordForm.tsx";
import { useRecordDraft } from "../record/use-record-draft.ts";
import { ConfirmRecord } from "./ConfirmRecord.tsx";

/** a new record: its fields, then "is it all right?" with what the hub noticed, and only then a save */
export function NewRecordDialog({
  type,
  car,
  category,
  onClose,
}: {
  type: EntryType;
  car: string;
  category?: ExpenseCategory;
  onClose: () => void;
}) {
  const t = useT();
  const known = useCarData(car).data;
  const save = useSave("/record");
  const check = useAsk("/record/check", CheckData);
  const form = useRecordDraft(() => ({
    draft: blankDraft(category ? { category } : {}),
    items: type === "repair" ? [blankItem("work"), blankItem("part")] : [],
  }));
  const [errors, setErrors] = useState<Complaints>({});
  const [checked, setChecked] = useState<CheckData | null>(null);
  // the grade follows the fuel of the car until one is picked
  const draft =
    type === "fuel" && form.draft.grade === "" && !form.touched.grade
      ? { ...form.draft, grade: gradeFor(known?.car.fuelType, t) }
      : form.draft;
  const lines = itemsOf(form.items);
  const body = recordOf(type, car, draft, lines ?? []);
  const verify = (): void => {
    const found = complaintsOf(type, draft, known?.car.odometer ?? null);
    setErrors(found);
    if (Object.keys(found).length > 0 || lines === null) return;
    check.mutate({ record: body }, { onSuccess: setChecked });
  };
  if (checked) {
    return (
      <ConfirmRecord
        type={type}
        draft={draft}
        lines={lines ?? []}
        car={known?.car}
        check={checked}
        saving={save.isPending}
        error={save.error}
        onSave={() => save.mutate(body, { onSuccess: onClose })}
        onEdit={() => {
          save.reset();
          setChecked(null);
        }}
        onClose={onClose}
      />
    );
  }
  return (
    <FormSheet
      title={type === "expense" ? t(`categories.${draft.category}`) : t(`new.${type}`)}
      dirty={form.dirty}
      onClose={onClose}
      action={{ label: t("form.check"), run: verify, loading: check.isPending }}
    >
      <RecordForm
        type={type}
        draft={draft}
        errors={errors}
        car={known?.car}
        kmPerDay={known?.summary.kmPerDay ?? null}
        items={form.items}
        setItems={form.setItems}
        fresh
        set={(patch) => {
          setErrors((current) =>
            Object.fromEntries(Object.entries(current).filter(([name]) => !(name in patch))),
          );
          form.set(patch);
        }}
      />
      {lines === null && <p className="text-danger text-xs">{t("complaints.lines")}</p>}
      {check.error !== null && <Problem error={check.error} />}
    </FormSheet>
  );
}
