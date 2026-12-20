import { useT } from "@mosaic/sdk/frontend";
import { SearchField } from "@mosaic/ui/components/search-field";
import { Trophy } from "@phosphor-icons/react";
import { useState } from "react";
import type { ExerciseSummary } from "../../shared/contract.ts";
import { nameKey } from "../../shared/names.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { ExerciseRow } from "./ExerciseRow.tsx";

/** a short list is read at a glance and needs no search */
const SEARCHED_FROM = 9;

export function ExerciseTable({
  exercises,
  onOpen,
}: {
  exercises: readonly ExerciseSummary[];
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const found = exercises.filter((item) => nameKey(item.name).includes(nameKey(query)));
  return (
    <SectionCard icon={Trophy} title={t("progress.records")} meta={exercises.length}>
      {exercises.length >= SEARCHED_FROM && (
        <SearchField value={query} onChange={setQuery} label={t("progress.search")} />
      )}
      {found.length === 0 && (
        <p className="text-muted-foreground py-4 text-center text-sm">{t("progress.notFound")}</p>
      )}
      <ul className="flex flex-col">
        {found.map((exercise) => (
          <ExerciseRow key={exercise.id} exercise={exercise} onOpen={() => onOpen(exercise.id)} />
        ))}
      </ul>
    </SectionCard>
  );
}
