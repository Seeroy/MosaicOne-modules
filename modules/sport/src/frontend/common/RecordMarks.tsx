import { useT } from "@mosaic/sdk/frontend";
import { Trophy } from "@phosphor-icons/react";
import type { ExerciseView } from "../../shared/contract.ts";

/** the records a workout set, named by exercise */
export function RecordMarks({ exercises }: { exercises: readonly ExerciseView[] }) {
  const t = useT();
  const beaten = exercises.filter((exercise) => exercise.records.length > 0);
  if (beaten.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {beaten.map((exercise) => (
        <li
          key={exercise.exerciseId}
          className="bg-accent-soft text-accent-text inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs"
        >
          <Trophy weight="duotone" className="size-3.5" aria-hidden="true" />
          {t("record.new", {
            name: exercise.name,
            what: exercise.records.map((type) => t(`record.${type}`)).join(", "),
          })}
        </li>
      ))}
    </ul>
  );
}
