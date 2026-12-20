import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { ArrowSquareOut, Barbell, LinkBreak } from "@phosphor-icons/react";
import type { VisitView } from "../../../shared/gym/contract.ts";
import { ExerciseLines } from "./ExerciseLines.tsx";

export function LinkedWorkout({
  visit,
  canLeave,
  onUnlink,
}: {
  visit: VisitView;
  /** false while the window holds changes leaving would lose */
  canLeave: boolean;
  onUnlink: () => void;
}) {
  const t = useT();
  const navigate = useNavigate();
  return (
    <section className="flex flex-col gap-2">
      <header className="flex flex-wrap items-center gap-2">
        <Barbell weight="duotone" className="text-accent-text size-5" aria-hidden="true" />
        <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">{visit.workoutTitle}</h3>
        <Button
          variant="ghost"
          size="sm"
          disabled={!canLeave}
          onClick={() => navigate(`/m/sport/${visit.workoutId}`)}
        >
          <ArrowSquareOut weight="duotone" aria-hidden="true" />
          {t("gym.workout.open")}
        </Button>
        <Button variant="ghost" size="sm" onClick={onUnlink}>
          <LinkBreak weight="duotone" aria-hidden="true" />
          {t("gym.workout.unlink")}
        </Button>
      </header>
      {visit.workout && <ExerciseLines lines={visit.workout.exercises} />}
    </section>
  );
}
