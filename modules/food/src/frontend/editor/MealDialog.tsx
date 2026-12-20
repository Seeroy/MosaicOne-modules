import { RelatedRecords, useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { confirmDialog } from "@mosaic/ui/modals";
import { ForkKnife, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import { useSend } from "../api/use-send.ts";
import { MealFormFields } from "./MealFormFields.tsx";
import { isChanged, type MealForm, readForm } from "./meal-form.ts";
import { ProblemNote } from "./ProblemNote.tsx";

/** One meal: written anew without a model, or an opened record to correct */
export function MealDialog({
  open,
  id,
  initial,
  today,
  unknown = [],
  onClose,
}: {
  open: boolean;
  /** undefined for a new entry */
  id: string | undefined;
  initial: MealForm;
  today: string;
  /** words of a typed line that could not be counted */
  unknown?: readonly string[] | undefined;
  onClose: () => void;
}) {
  const t = useT();
  const { send, busy } = useSend();
  const [base] = useState(initial);
  const [form, setForm] = useState(initial);
  const read = readForm(form, today);
  // a form filled from words or a barcode is worth saving as it is, and worth a question before it is lost
  const changed = isChanged(base, form) || (!id && base.items.length > 0);

  const save = async (): Promise<void> => {
    if (!("fields" in read)) return;
    const done = await send({
      method: id ? "PUT" : "POST",
      path: "/meal",
      body: id ? { id, fields: read.fields } : read.fields,
      done: "editor.saved",
    });
    if (done) onClose();
  };

  const remove = async (saved: string): Promise<void> => {
    const agreed = await confirmDialog({
      title: t("editor.removeTitle"),
      description: t("editor.removeText"),
      destructive: true,
    });
    if (!agreed) return;
    const done = await send({
      method: "DELETE",
      path: "/meal",
      query: { id: saved },
      done: "editor.removed",
    });
    if (done) onClose();
  };

  return (
    <EditorDialog
      open={open}
      onClose={onClose}
      mark={
        <EditorMark>
          <ForkKnife weight="duotone" />
        </EditorMark>
      }
      label={id ? t("editor.edit") : t("editor.new")}
      dirty={changed}
      saving={busy}
      canSave={"fields" in read && changed}
      onSave={() => void save()}
      actions={
        id && (
          <Tooltip content={t("editor.remove")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("editor.remove")}
              disabled={busy}
              onClick={() => void remove(id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      {unknown.length > 0 && (
        <p role="status" className="bg-accent-soft rounded-control px-3 py-2 text-[13px]">
          {t("editor.unknown", { names: unknown.join(", ") })}
        </p>
      )}
      <MealFormFields form={form} today={today} onChange={setForm} />
      {/* an untouched new form has nothing to complain about yet */}
      {"problem" in read && (changed || id) && <ProblemNote problem={read.problem} />}
      {id && <RelatedRecords entity="meal" id={id} />}
    </EditorDialog>
  );
}
