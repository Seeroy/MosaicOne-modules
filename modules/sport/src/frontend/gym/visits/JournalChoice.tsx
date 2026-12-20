import { useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Barbell } from "@phosphor-icons/react";
import { useDayWorkouts } from "../api/use-gym.ts";
import { LoadFailure } from "../../common/LoadFailure.tsx";
import { ExerciseLines } from "./ExerciseLines.tsx";

/** a done workout of the day taken from the journal */
export function JournalChoice({
  date,
  picked,
  onPick,
}: {
  date: string;
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const t = useT();
  const found = useDayWorkouts(date, true);
  if (found.isError)
    return (
      <LoadFailure error={found.error} back="/m/sport/gym" onRetry={() => void found.refetch()} />
    );
  if (!found.data) {
    return (
      <div
        role="status"
        aria-label={t("loading")}
        className="bg-track rounded-control h-10 animate-pulse motion-reduce:animate-none"
      />
    );
  }
  const { workouts } = found.data;
  if (workouts.length === 0) {
    return <p className="text-muted-foreground text-[13px]">{t("gym.journal.empty")}</p>;
  }
  const chosen = workouts.find((workout) => workout.id === picked);
  return (
    <div className="flex flex-col gap-2">
      <SelectField
        aria-label={t("gym.journal.label")}
        placeholder={t("gym.journal.label")}
        icon={Barbell}
        value={picked}
        onValueChange={onPick}
        options={workouts.map((workout) => ({ value: workout.id, label: workout.title }))}
      />
      {chosen && <ExerciseLines lines={chosen.exercises} />}
    </div>
  );
}
