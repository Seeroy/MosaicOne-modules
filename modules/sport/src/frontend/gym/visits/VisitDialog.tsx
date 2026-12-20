import { RelatedRecords, useLocale, useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Textarea } from "@mosaic/ui/components/ui/textarea";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Barbell, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { Overview, VisitView } from "../../../shared/gym/contract.ts";
import { dayText } from "../../../shared/days.ts";
import { MAX_VISIT_NOTE } from "../../../shared/gym/limits.ts";
import { useSportAction } from "../../api/use-sport-action.ts";
import { chargeNote } from "./charge-note.ts";
import { LinkedWorkout } from "./LinkedWorkout.tsx";
import { SecondVisit } from "./SecondVisit.tsx";
import { clashOf, draftOf, inputOf, isChanged, problemOf, type VisitDraft } from "./visit-draft.ts";
import { VisitWhen } from "./VisitWhen.tsx";
import { WorkoutPicker } from "./WorkoutPicker.tsx";

/** One visit: a new one, or one of the history */
export function VisitDialog({
  open,
  visit,
  overview,
  onClose,
}: {
  open: boolean;
  /** undefined for a new one */
  visit: VisitView | undefined;
  overview: Overview;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { act, busy } = useSportAction();
  const { today, days } = overview;
  const [base] = useState(() => draftOf(visit, today));
  const [draft, setDraft] = useState(base);
  const set = (patch: Partial<VisitDraft>): void => setDraft((now) => ({ ...now, ...patch }));
  const day = days.find((item) => item.date === draft.date);
  const clash = clashOf(draft, visit, day?.visits ?? []);
  const problem = problemOf(draft, clash);
  const changed = isChanged(base, draft);
  const fresh = visit === undefined;
  const fixed = visit !== undefined && !days.some((item) => item.date === visit.date);
  const linked = visit?.workoutId && !draft.unlinked ? visit : null;

  const save = async (): Promise<void> => {
    if (await act("sport.save_visit", inputOf(base, draft, visit))) onClose();
  };
  const remove = async (id: string): Promise<void> => {
    if (await act("sport.remove_visit", { id })) onClose();
  };

  return (
    <EditorDialog
      open={open}
      name={visit && dayText(visit.date, locale)}
      onClose={onClose}
      mark={
        <EditorMark>
          <Barbell weight="duotone" />
        </EditorMark>
      }
      label={fresh ? t("gym.visit.new") : t("gym.visit.title")}
      dirty={changed}
      saving={busy}
      canSave={problem === null && (fresh || changed)}
      onSave={() => void save()}
      actions={
        visit && (
          <Tooltip content={t("gym.visit.delete")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("gym.visit.delete")}
              disabled={busy}
              // the hub asks before anything is deleted
              onClick={() => void remove(visit.id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      <VisitWhen draft={draft} days={days} today={today} fixed={fixed} onChange={set} />
      <p className="text-muted-foreground text-[13px]">
        {visit?.club
          ? t("gym.visit.chargedTo", { club: visit.club })
          : day && clash !== "joins" && chargeNote(day, locale, t)}
      </p>
      <SecondVisit clash={clash} second={draft.second} onChange={(second) => set({ second })} />
      {linked ? (
        <LinkedWorkout
          visit={linked}
          canLeave={!changed}
          onUnlink={() => set({ unlinked: true })}
        />
      ) : (
        <WorkoutPicker draft={draft} onChange={set} />
      )}
      <Textarea
        value={draft.note}
        maxLength={MAX_VISIT_NOTE}
        placeholder={t("gym.fields.note")}
        aria-label={t("gym.fields.note")}
        onChange={(event) => set({ note: event.target.value })}
      />
      {problem && problem !== "second" && (
        <p role="alert" className="text-danger text-[13px]">
          {t(`gym.problems.${problem}`)}
        </p>
      )}
      {visit && <RelatedRecords entity="visit" id={visit.id} />}
    </EditorDialog>
  );
}
