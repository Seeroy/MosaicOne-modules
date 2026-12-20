import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { ListBullets, MagicWand, Prohibit } from "@phosphor-icons/react";
import { JournalChoice } from "./JournalChoice.tsx";
import { type VisitDraft, WORKOUT_MODES } from "./visit-draft.ts";
import { WordsInput } from "./WordsInput.tsx";

const MODE_ICON = { none: Prohibit, journal: ListBullets, words: MagicWand };

/** how the visit gets its workout: not at all, from the journal, or typed in */
export function WorkoutPicker({
  draft,
  onChange,
}: {
  draft: VisitDraft;
  onChange: (patch: Partial<VisitDraft>) => void;
}) {
  const t = useT();
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-muted-foreground text-xs">{t("gym.workout.title")}</h3>
      <Segmented
        label={t("gym.workout.title")}
        value={draft.mode}
        onChange={(mode) => onChange({ mode })}
        options={WORKOUT_MODES.map((mode) => ({
          value: mode,
          label: t(`gym.workout.mode.${mode}`),
          icon: MODE_ICON[mode],
        }))}
      />
      {draft.mode === "journal" && (
        <JournalChoice
          date={draft.date}
          picked={draft.picked}
          onPick={(picked) => onChange({ picked })}
        />
      )}
      {draft.mode === "words" && (
        <WordsInput
          words={draft.words}
          read={draft.read}
          onWords={(words) => onChange({ words, read: null })}
          onRead={(read) => onChange({ read })}
        />
      )}
    </section>
  );
}
