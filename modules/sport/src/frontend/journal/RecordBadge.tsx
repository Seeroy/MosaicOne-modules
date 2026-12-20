import { useT } from "@mosaic/sdk/frontend";
import { Trophy } from "@phosphor-icons/react";
import type { ExerciseView } from "../../shared/contract.ts";

/** a row of a list only names where a record fell, the workout itself says which */
export function RecordBadge({ exercises }: { exercises: readonly ExerciseView[] }) {
  const t = useT();
  const names = exercises
    .filter((exercise) => exercise.records.length > 0)
    .map((exercise) => exercise.name);
  if (names.length === 0) return null;
  return (
    <span className="bg-accent-soft text-accent-text inline-flex max-w-full items-center gap-1 self-start rounded-full px-2 py-0.5 text-xs">
      <Trophy weight="duotone" className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{t("record.in", { names: names.join(", ") })}</span>
    </span>
  );
}
