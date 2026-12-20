import { useLocale, useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Scan, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { ScreenshotView } from "../../shared/contract.ts";
import { useSend } from "../api/use-send.ts";
import { ReviewReport } from "./ReviewReport.tsx";
import { formOf, problemOf, type ReportForm, reportOf } from "./report-form.ts";

/** What was read from a screenshot, to be checked and corrected before anything is written */
export function ReviewDialog({
  open,
  shot,
  today,
  onClose,
}: {
  open: boolean;
  shot: ScreenshotView;
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { send, busy } = useSend();
  const [base] = useState(() => shot.reports.map((report) => formOf(report, locale)));
  const [forms, setForms] = useState<ReportForm[]>(base);
  const ready = forms.length > 0 && forms.every((form) => problemOf(form, today) === null);

  const save = async (): Promise<void> => {
    const done = await send({
      method: "POST",
      path: "/screenshots/accept",
      body: { id: shot.id, reports: forms.map(reportOf) },
      done: "review.saved",
    });
    if (done) onClose();
  };
  const discard = async (): Promise<void> => {
    const done = await send({
      method: "DELETE",
      path: "/screenshots",
      query: { id: shot.id },
      done: "review.discarded",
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
      dirty={forms !== base}
      saving={busy}
      canSave={ready}
      onSave={() => void save()}
      actions={
        <Tooltip content={t("review.discard")}>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("review.discard")}
            disabled={busy}
            onClick={() => void discard()}
          >
            <Trash />
          </Button>
        </Tooltip>
      }
    >
      <p className="text-muted-foreground text-[13px]">{t("review.hint")}</p>
      {forms.map((form, index) => (
        <ReviewReport
          // the reports of one reading keep their places
          key={index}
          form={form}
          today={today}
          divided={index > 0}
          onChange={(next) => setForms(forms.map((item, at) => (at === index ? next : item)))}
        />
      ))}
    </EditorDialog>
  );
}
