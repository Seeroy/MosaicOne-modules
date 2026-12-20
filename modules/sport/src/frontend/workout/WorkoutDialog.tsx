import { RelatedRecords, useT } from "@mosaic/sdk/frontend";
import { EditorDialog, editorTitle } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Textarea } from "@mosaic/ui/components/ui/textarea";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Trash, Warning } from "@phosphor-icons/react";
import { useState } from "react";
import type { WorkoutView } from "../../shared/contract.ts";
import { MAX_NAME, MAX_NOTE } from "../../shared/limits.ts";
import { useSportAction } from "../api/use-sport-action.ts";
import { KIND_ICON } from "../common/kind-look.ts";
import { RecordMarks } from "../common/RecordMarks.tsx";
import { ExerciseList } from "./ExerciseList.tsx";
import { SourceFields } from "./SourceFields.tsx";
import { WhenFields } from "./WhenFields.tsx";
import { inputOf, isChanged, problemOf, type WorkoutForm } from "./workout-draft.ts";

/** One workout: a new one filled by hand or from words, or one of the journal */
export function WorkoutDialog({
  open,
  initial,
  workout,
  unread,
  names,
  today,
  onClose,
}: {
  open: boolean;
  initial: WorkoutForm;
  /** undefined for a new one */
  workout?: WorkoutView | undefined;
  /** pieces of a description nothing could be told from */
  unread?: readonly string[] | undefined;
  names: readonly string[];
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const { act, busy } = useSportAction();
  const [base] = useState(initial);
  const [form, setForm] = useState(initial);
  const set = (patch: Partial<WorkoutForm>): void => setForm({ ...form, ...patch });
  const problem = problemOf(form, today);
  const changed = isChanged(base, form);
  const fresh = workout === undefined;
  const Mark = KIND_ICON[workout?.kind ?? "other"];

  const save = async (): Promise<void> => {
    const input = inputOf(form);
    const done = await act(
      "sport.save_workout",
      workout
        ? { id: workout.id, ...input }
        : { ...input, ...(form.program && { program: form.program }) },
    );
    if (done) onClose();
  };
  const remove = async (id: string): Promise<void> => {
    if (await act("sport.remove_workout", { id })) onClose();
  };

  return (
    <EditorDialog
      open={open}
      name={form.title || workout?.title}
      onClose={onClose}
      mark={
        <EditorMark>
          <Mark weight="duotone" />
        </EditorMark>
      }
      label={fresh ? t("workout.new") : t("workout.title")}
      dirty={changed}
      saving={busy}
      // a new one is worth saving as it is offered, an old one only once changed
      canSave={problem === null && (fresh || changed)}
      onSave={() => void save()}
      actions={
        workout && (
          <Tooltip content={t("workout.delete")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("workout.delete")}
              disabled={busy}
              // the hub asks before anything is deleted
              onClick={() => void remove(workout.id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      <input
        value={form.title}
        maxLength={MAX_NAME}
        placeholder={workout?.title ?? t("fields.title")}
        aria-label={t("fields.title")}
        onChange={(event) => set({ title: event.target.value })}
        className={editorTitle}
      />
      {workout && <RecordMarks exercises={workout.exercises} />}
      {unread && unread.length > 0 && (
        <p className="text-warn flex items-start gap-2 text-[13px]">
          <Warning weight="duotone" className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {t("describe.unread", { what: unread.join("; ") })}
        </p>
      )}
      <WhenFields form={form} onChange={set} />
      <SourceFields form={form} fresh={fresh} onChange={set} />
      <ExerciseList
        exercises={form.exercises}
        names={names}
        onChange={(exercises) => set({ exercises })}
      />
      <Textarea
        value={form.note}
        maxLength={MAX_NOTE}
        placeholder={t("fields.note")}
        aria-label={t("fields.note")}
        onChange={(event) => set({ note: event.target.value })}
      />
      {problem && (fresh || changed) && (
        <p role="alert" className="text-danger text-[13px]">
          {t(`problems.${problem}`)}
        </p>
      )}
      {workout && <RelatedRecords entity="workout" id={workout.id} />}
    </EditorDialog>
  );
}
