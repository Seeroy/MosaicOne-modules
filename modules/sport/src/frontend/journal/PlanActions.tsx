import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Check, SkipForward } from "@phosphor-icons/react";
import type { WorkoutView } from "../../shared/contract.ts";
import { useSportAction } from "../api/use-sport-action.ts";

/** What can be said of a plan without opening it: it happened, or it will not */
export function PlanActions({ workout, today }: { workout: WorkoutView; today: string }) {
  const t = useT();
  const { act, busy } = useSportAction();
  // a plan of a day to come is not ticked off by accident
  const due = workout.date <= today;
  return (
    <div className="flex shrink-0 items-center gap-1">
      {due && (
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          aria-label={t("plan.doneOf", { name: workout.title })}
          onClick={() => void act("sport.complete_workout", { id: workout.id })}
        >
          <Check weight="bold" aria-hidden="true" />
          {t("plan.done")}
        </Button>
      )}
      <Tooltip content={t("plan.skip")}>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={busy}
          aria-label={t("plan.skipOf", { name: workout.title })}
          onClick={() => void act("sport.save_workout", { id: workout.id, status: "skipped" })}
        >
          <SkipForward />
        </Button>
      </Tooltip>
    </div>
  );
}
