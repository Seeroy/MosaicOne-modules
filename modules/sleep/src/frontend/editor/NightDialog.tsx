import { RelatedRecords, useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { confirmDialog } from "@mosaic/ui/modals";
import { Moon, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import { useSend } from "../api/use-send.ts";
import { NightFormFields } from "./NightFormFields.tsx";
import { isChanged, type NightForm, readForm } from "./night-form.ts";
import { ProblemNote } from "./ProblemNote.tsx";

/** One night: typed anew without a model, or an opened record to correct */
export function NightDialog({
  open,
  id,
  initial,
  today,
  onClose,
}: {
  open: boolean;
  /** undefined for a new entry */
  id: string | undefined;
  initial: NightForm;
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const { send, busy } = useSend();
  const [base] = useState(initial);
  const [form, setForm] = useState(initial);
  const read = readForm(form, today);
  const changed = isChanged(base, form);

  const save = async (): Promise<void> => {
    if (!("fields" in read)) return;
    const done = await send({
      method: id ? "PUT" : "POST",
      path: "/night",
      body: id ? { id, ...read.fields } : read.fields,
      done: "night.saved",
    });
    if (done) onClose();
  };

  const remove = async (saved: string): Promise<void> => {
    const agreed = await confirmDialog({
      title: t("night.removeTitle"),
      description: t("night.removeText"),
      destructive: true,
    });
    if (!agreed) return;
    const done = await send({
      method: "DELETE",
      path: "/night",
      query: { id: saved },
      done: "night.removed",
    });
    if (done) onClose();
  };

  return (
    <EditorDialog
      open={open}
      onClose={onClose}
      mark={
        <EditorMark>
          <Moon weight="duotone" />
        </EditorMark>
      }
      label={id ? t("night.edit") : t("night.new")}
      dirty={changed}
      saving={busy}
      canSave={"fields" in read && (!id || changed)}
      onSave={() => void save()}
      actions={
        id && (
          <Tooltip content={t("night.remove")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("night.remove")}
              disabled={busy}
              onClick={() => void remove(id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      {!id && <p className="text-muted-foreground text-[13px]">{t("night.mergeHint")}</p>}
      <NightFormFields form={form} today={today} onChange={setForm} />
      {/* an untouched new form has nothing to complain about yet */}
      {"problem" in read && (changed || id) && <ProblemNote problem={read.problem} />}
      {id && <RelatedRecords entity="night" id={id} />}
    </EditorDialog>
  );
}
