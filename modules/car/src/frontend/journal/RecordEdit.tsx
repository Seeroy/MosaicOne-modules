import { useT } from "@mosaic/sdk/frontend";
import { FormSheet } from "@mosaic/ui/components/form-sheet";
import { useState } from "react";
import type { EntryDetail } from "../../shared/contract.ts";
import { ChangeInput } from "../../shared/input.ts";
import { useCarData } from "../api/use-car.ts";
import { useSave } from "../api/use-save.ts";
import { Problem } from "../common/Problem.tsx";
import { changeOf } from "../record/body.ts";
import { draftOf } from "../record/draft.ts";
import { type Complaints, complaintsOf } from "../record/errors.ts";
import { itemDrafts, itemsOf } from "../record/items.ts";
import { RecordForm } from "../record/RecordForm.tsx";
import { useRecordDraft } from "../record/use-record-draft.ts";

export function RecordEdit({ detail, onDone }: { detail: EntryDetail; onDone: () => void }) {
  const t = useT();
  const { entry } = detail;
  const car = useCarData(entry.carId).data?.car;
  const save = useSave("/record/change");
  const form = useRecordDraft(() => ({
    draft: draftOf(entry),
    items: itemDrafts(entry.items),
  }));
  const [errors, setErrors] = useState<Complaints>({});
  const [refused, setRefused] = useState(false);
  const lines = itemsOf(form.items);
  const submit = (): void => {
    // an old record keeps what it never had: only what was changed may be complained about
    const before = complaintsOf(entry.type, form.base.draft, null);
    const found = Object.fromEntries(
      Object.entries(complaintsOf(entry.type, form.draft, null)).filter(
        ([name]) => !(name in before),
      ),
    );
    setErrors(found);
    if (Object.keys(found).length > 0 || lines === null) return;
    const edited = JSON.stringify(lines) !== JSON.stringify(itemsOf(form.base.items));
    const body = {
      ...changeOf(entry, form.base.draft, form.draft),
      ...(edited && { items: lines }),
    };
    const fits = ChangeInput.safeParse(body).success;
    setRefused(!fits);
    if (fits) save.mutate(body, { onSuccess: onDone });
  };
  return (
    <FormSheet
      title={t("record.change")}
      dirty={form.dirty}
      onClose={onDone}
      action={{
        label: t("record.save"),
        run: submit,
        loading: save.isPending,
        disabled: !form.dirty,
      }}
    >
      <RecordForm
        type={entry.type}
        draft={form.draft}
        errors={errors}
        car={car}
        kmPerDay={null}
        items={form.items}
        setItems={form.setItems}
        set={form.set}
        fresh={false}
      />
      {lines === null && <p className="text-danger text-xs">{t("complaints.lines")}</p>}
      {refused && <p className="text-danger text-xs">{t("complaints.refused")}</p>}
      {save.error !== null && <Problem error={save.error} />}
    </FormSheet>
  );
}
