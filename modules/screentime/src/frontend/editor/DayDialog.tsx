import { useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { confirmDialog } from "@mosaic/ui/modals";
import { Clock, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import { useSend } from "../api/use-send.ts";
import { ProblemNote } from "./ProblemNote.tsx";
import { ReportFields } from "./ReportFields.tsx";
import { isChanged, problemOf, type ReportForm, reportOf } from "./report-form.ts";

/** One day of one device: typed anew without a model, or an opened record to correct */
export function DayDialog({
  open,
  initial,
  saved,
  today,
  onClose,
}: {
  open: boolean;
  initial: ReportForm;
  /** the day is already written down, saving replaces it with what the form shows */
  saved: boolean;
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const { send, busy } = useSend();
  const [base] = useState(initial);
  const [form, setForm] = useState(initial);
  const problem = problemOf(form, today);
  const changed = isChanged(base, form);
  // an untouched new form has nothing to complain about yet
  const shown = problem !== null && (changed || saved) ? problem : null;

  const save = async (): Promise<void> => {
    const done = await send({
      method: saved ? "PUT" : "POST",
      path: "/day",
      body: reportOf(form),
      done: "day.saved",
    });
    if (done) onClose();
  };

  const remove = async (): Promise<void> => {
    const agreed = await confirmDialog({
      title: t("day.removeTitle"),
      description: t("day.removeText"),
      destructive: true,
    });
    if (!agreed) return;
    const done = await send({
      method: "DELETE",
      path: "/day",
      query: { date: base.date, device: base.device },
      done: "day.removed",
    });
    if (done) onClose();
  };

  return (
    <EditorDialog
      open={open}
      onClose={onClose}
      mark={
        <EditorMark>
          <Clock weight="duotone" />
        </EditorMark>
      }
      label={saved ? t("day.edit") : t("day.new")}
      dirty={changed}
      saving={busy}
      canSave={problem === null && (!saved || changed)}
      onSave={() => void save()}
      actions={
        saved && (
          <Tooltip content={t("day.remove")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("day.remove")}
              disabled={busy}
              onClick={() => void remove()}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      {!saved && <p className="text-muted-foreground text-[13px]">{t("day.mergeHint")}</p>}
      <ReportFields form={form} today={today} locked={saved} onChange={setForm} />
      {shown && <ProblemNote problem={shown} />}
    </EditorDialog>
  );
}
