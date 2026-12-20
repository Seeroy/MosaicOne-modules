import { RelatedRecords, useLocale, useT } from "@mosaic/sdk/frontend";
import { EditorDialog, editorTitle } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Switch } from "@mosaic/ui/components/ui/switch";
import { Textarea } from "@mosaic/ui/components/ui/textarea";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Plus, Repeat, Trash } from "@phosphor-icons/react";
import { useId, useState } from "react";
import type { ProgramView } from "../../shared/contract.ts";
import { MAX_NAME, MAX_NOTE, MAX_PROGRAM_DAYS } from "../../shared/limits.ts";
import { useSportAction } from "../api/use-sport-action.ts";
import { DayEditor } from "./DayEditor.tsx";
import {
  emptyDay,
  programFormOf,
  programInput,
  programProblem,
  type ProgramForm,
} from "./program-draft.ts";

export function ProgramDialog({
  open,
  program,
  today,
  onClose,
}: {
  open: boolean;
  /** undefined for a new one */
  program: ProgramView | undefined;
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const activeId = useId();
  const { act, busy } = useSportAction();
  const dayName = (index: number): string => t("program.day", { n: index + 1 });
  const [base] = useState(() => programFormOf(program, locale, dayName(0)));
  const [form, setForm] = useState(base);
  const set = (patch: Partial<ProgramForm>): void => setForm({ ...form, ...patch });
  const problem = programProblem(form, today, locale);
  const changed = form !== base;

  const save = async (): Promise<void> => {
    const input = programInput(form, today, locale);
    const done = await act("sport.save_program", program ? { id: program.id, ...input } : input);
    if (done) onClose();
  };
  const remove = async (id: string): Promise<void> => {
    if (await act("sport.remove_program", { id })) onClose();
  };

  return (
    <EditorDialog
      open={open}
      name={form.name}
      onClose={onClose}
      mark={
        <EditorMark>
          <Repeat weight="duotone" />
        </EditorMark>
      }
      label={program ? t("program.title") : t("program.new")}
      dirty={changed}
      saving={busy}
      canSave={problem === null && changed}
      onSave={() => void save()}
      actions={
        program && (
          <Tooltip content={t("program.delete")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("program.delete")}
              disabled={busy}
              onClick={() => void remove(program.id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      <input
        value={form.name}
        maxLength={MAX_NAME}
        placeholder={t("program.name")}
        aria-label={t("program.name")}
        onChange={(event) => set({ name: event.target.value })}
        className={editorTitle}
      />
      <label htmlFor={activeId} className="flex items-center gap-3 text-sm">
        <Switch id={activeId} checked={form.active} onCheckedChange={(active) => set({ active })} />
        {t("program.activeHint")}
      </label>
      <p className="text-muted-foreground text-[13px]">{t("program.linesHint")}</p>
      <ul className="flex flex-col gap-2">
        {form.days.map((day) => (
          <DayEditor
            key={day.key}
            day={day}
            today={today}
            onChange={(next) =>
              set({ days: form.days.map((item) => (item.key === next.key ? next : item)) })
            }
            onRemove={
              form.days.length > 1
                ? () => set({ days: form.days.filter((item) => item.key !== day.key) })
                : undefined
            }
          />
        ))}
      </ul>
      <Button
        variant="outline"
        className="self-start"
        disabled={form.days.length >= MAX_PROGRAM_DAYS}
        onClick={() => set({ days: [...form.days, emptyDay(dayName(form.days.length))] })}
      >
        <Plus weight="bold" aria-hidden="true" />
        {t("program.addDay")}
      </Button>
      <Textarea
        value={form.note}
        maxLength={MAX_NOTE}
        placeholder={t("fields.note")}
        aria-label={t("fields.note")}
        onChange={(event) => set({ note: event.target.value })}
      />
      {problem && changed && (
        <p role="alert" className="text-danger text-[13px]">
          {t(`program.problems.${problem}`)}
        </p>
      )}
      {program && <RelatedRecords entity="program" id={program.id} />}
    </EditorDialog>
  );
}
