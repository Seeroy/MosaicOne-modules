import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Plus } from "@phosphor-icons/react";
import { useId } from "react";
import { MAX_EXERCISES } from "../../shared/limits.ts";
import { NameSuggestions } from "../common/NameSuggestions.tsx";
import { ExerciseEditor } from "./ExerciseEditor.tsx";
import { emptyExercise, type ExerciseRow } from "./workout-draft.ts";

export function ExerciseList({
  exercises,
  names,
  onChange,
}: {
  exercises: readonly ExerciseRow[];
  names: readonly string[];
  onChange: (exercises: ExerciseRow[]) => void;
}) {
  const t = useT();
  const listId = useId();
  return (
    <section className="flex flex-col gap-2" aria-label={t("exercise.many")}>
      <NameSuggestions id={listId} names={names} />
      <ul className="flex flex-col gap-2">
        {exercises.map((exercise) => (
          <ExerciseEditor
            key={exercise.key}
            exercise={exercise}
            listId={listId}
            onChange={(next) =>
              onChange(exercises.map((item) => (item.key === next.key ? next : item)))
            }
            onRemove={() => onChange(exercises.filter((item) => item.key !== exercise.key))}
          />
        ))}
      </ul>
      <Button
        variant="outline"
        className="self-start"
        disabled={exercises.length >= MAX_EXERCISES}
        onClick={() => onChange([...exercises, emptyExercise()])}
      >
        <Plus weight="bold" aria-hidden="true" />
        {t("exercise.add")}
      </Button>
    </section>
  );
}
