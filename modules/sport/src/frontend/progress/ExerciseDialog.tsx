import { useT } from "@mosaic/sdk/frontend";
import { EditorDialog, editorTitle } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Textarea } from "@mosaic/ui/components/ui/textarea";
import { useState } from "react";
import type { ExerciseDetail } from "../../shared/contract.ts";
import { EXERCISE_KINDS } from "../../shared/kinds.ts";
import { MAX_ALIASES, MAX_NAME } from "../../shared/limits.ts";
import { useSportAction } from "../api/use-sport-action.ts";
import { KIND_ICON } from "../common/kind-look.ts";
import { MergeField } from "./MergeField.tsx";

const namesOf = (text: string): string[] =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/** The name of an exercise, its kind and the other names it answers to */
export function ExerciseDialog({
  open,
  detail,
  onClose,
}: {
  open: boolean;
  detail: ExerciseDetail;
  onClose: () => void;
}) {
  const t = useT();
  const { act, busy } = useSportAction();
  const { exercise, others } = detail;
  const [name, setName] = useState(exercise.name);
  const [kind, setKind] = useState(exercise.kind);
  const [aliases, setAliases] = useState(exercise.aliases.join("\n"));
  const list = namesOf(aliases);
  const changed =
    name !== exercise.name || kind !== exercise.kind || aliases !== exercise.aliases.join("\n");
  const fits =
    name.trim() !== "" &&
    list.length <= MAX_ALIASES &&
    list.every((item) => item.length <= MAX_NAME);
  const Mark = KIND_ICON[kind];
  const save = async (): Promise<void> => {
    const input = { id: exercise.id, name: name.trim(), kind, aliases: list };
    if (await act("sport.save_exercise", input)) onClose();
  };
  const merge = async (from: string): Promise<void> => {
    if (await act("sport.merge_exercises", { from, into: exercise.id })) onClose();
  };
  return (
    <EditorDialog
      open={open}
      name={name}
      onClose={onClose}
      mark={
        <EditorMark>
          <Mark weight="duotone" />
        </EditorMark>
      }
      label={t("exercise.title")}
      dirty={changed}
      saving={busy}
      canSave={changed && fits}
      onSave={() => void save()}
    >
      <input
        value={name}
        maxLength={MAX_NAME}
        aria-label={t("exercise.name")}
        placeholder={t("exercise.name")}
        onChange={(event) => setName(event.target.value)}
        className={editorTitle}
      />
      <SelectField
        aria-label={t("exercise.kind")}
        className="w-48"
        value={kind}
        onValueChange={(value) => setKind(EXERCISE_KINDS.find((item) => item === value) ?? kind)}
        options={EXERCISE_KINDS.map((value) => ({
          value,
          label: t(`kinds.${value}`),
          icon: KIND_ICON[value],
        }))}
      />
      <Textarea
        value={aliases}
        rows={3}
        aria-label={t("exercise.aliases")}
        placeholder={t("exercise.aliases")}
        onChange={(event) => setAliases(event.target.value)}
      />
      {others.length > 0 && (
        <MergeField others={others} busy={busy} onMerge={(from) => void merge(from)} />
      )}
    </EditorDialog>
  );
}
