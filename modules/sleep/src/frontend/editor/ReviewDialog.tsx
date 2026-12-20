import { useLocale, useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Scan, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { ScreenshotView } from "../../shared/contract.ts";
import { useSend } from "../api/use-send.ts";
import { NightFormFields } from "./NightFormFields.tsx";
import { formOf, isChanged, type NightForm, readForm } from "./night-form.ts";
import { ProblemNote } from "./ProblemNote.tsx";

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
  const [base] = useState(() => shot.nights.map((night) => formOf(night, locale)));
  const [forms, setForms] = useState<NightForm[]>(base);
  const reads = forms.map((form) => readForm(form, today));
  const nights = reads.flatMap((read) => ("fields" in read ? [read.fields] : []));

  const save = async (): Promise<void> => {
    const done = await send({
      method: "POST",
      path: "/screenshots/accept",
      body: { id: shot.id, nights },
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
      dirty={forms.some((form, index) => isChanged(base[index] ?? form, form))}
      saving={busy}
      canSave={forms.length > 0 && nights.length === forms.length}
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
      {forms.map((form, index) => {
        const read = reads[index];
        return (
          <div
            // the nights of one reading keep their places
            key={index}
            className={
              index > 0 ? "border-border flex flex-col gap-3 border-t pt-4" : "flex flex-col gap-3"
            }
          >
            <NightFormFields
              form={form}
              today={today}
              onChange={(next) => setForms(forms.map((item, at) => (at === index ? next : item)))}
            />
            {read && "problem" in read && <ProblemNote problem={read.problem} />}
          </div>
        );
      })}
    </EditorDialog>
  );
}
