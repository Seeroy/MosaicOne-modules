import { useLocale, useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Scan, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { PhotoView } from "../../shared/contract.ts";
import { useSend } from "../api/use-send.ts";
import { MealFormFields } from "../editor/MealFormFields.tsx";
import { isChanged, mealForm, readForm } from "../editor/meal-form.ts";
import { ProblemNote } from "../editor/ProblemNote.tsx";

/** What the model saw on a photo, to be checked and corrected before anything is written */
export function ReviewDialog({
  open,
  photo,
  today,
  onClose,
}: {
  open: boolean;
  photo: PhotoView;
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { send, busy } = useSend();
  const [base] = useState(() => mealForm({ ...photo, note: "" }, locale));
  const [form, setForm] = useState(base);
  const read = readForm(form, today);

  const save = async (): Promise<void> => {
    if (!("fields" in read)) return;
    const done = await send({
      method: "POST",
      path: "/photos/accept",
      body: { id: photo.id, meal: read.fields },
      done: "editor.saved",
    });
    if (done) onClose();
  };
  const discard = async (): Promise<void> => {
    const done = await send({
      method: "DELETE",
      path: "/photos",
      query: { id: photo.id },
      done: "pending.discarded",
    });
    if (done) onClose();
  };

  return (
    <EditorDialog
      open={open}
      onClose={onClose}
      mark={
        <EditorMark>
          <Scan weight="duotone" />
        </EditorMark>
      }
      label={t("review.title")}
      // the reading stays in the list, so closing loses only corrections
      dirty={isChanged(base, form)}
      saving={busy}
      canSave={"fields" in read}
      onSave={() => void save()}
      actions={
        <Tooltip content={t("pending.remove")}>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("pending.remove")}
            disabled={busy}
            onClick={() => void discard()}
          >
            <Trash />
          </Button>
        </Tooltip>
      }
    >
      <p className="text-muted-foreground text-[13px]">{t("review.hint")}</p>
      <MealFormFields form={form} today={today} onChange={setForm} />
      {"problem" in read && <ProblemNote problem={read.problem} />}
    </EditorDialog>
  );
}
