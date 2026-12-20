import { useLastOpened } from "@mosaic/sdk/frontend";
import { useState } from "react";
import { useWorkout } from "../api/use-sport.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import type { Opened } from "./opened.ts";
import { formOf, formOfSaved } from "./workout-draft.ts";
import { WorkoutDialog } from "./WorkoutDialog.tsx";

/** The window over a workout of an address, or over a new one */
export function WorkoutWindow({
  opened,
  names,
  today,
  onClose,
}: {
  opened: Opened | null;
  names: readonly string[];
  today: string;
  onClose: () => void;
}) {
  const shown = useLastOpened(opened);
  const id = shown?.value.kind === "saved" ? shown.value.id : undefined;
  const found = useWorkout(id);
  const [read, setRead] = useState<number>();
  if (shown && found.isSuccess && read !== shown.opening) setRead(shown.opening);
  if (!shown) return null;
  const common = { open: opened !== null, today, onClose };
  if (shown.value.kind === "new") {
    return (
      <WorkoutDialog
        key={shown.opening}
        {...common}
        names={names}
        unread={shown.value.unread}
        initial={formOf(shown.value.fields, today)}
      />
    );
  }
  if (!found.data) {
    // the read fails right after a delete too, and the window that showed the workout leaves by itself
    const lost = found.isError && read !== shown.opening && opened !== null;
    return lost ? (
      <LoadFailure error={found.error} back="/m/sport" onRetry={() => void found.refetch()} />
    ) : null;
  }
  const { workout, exerciseNames } = found.data;
  return (
    <WorkoutDialog
      key={shown.opening}
      {...common}
      names={exerciseNames}
      workout={workout}
      initial={formOfSaved(workout, today)}
    />
  );
}
