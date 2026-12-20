import type { WorkoutView } from "../../shared/contract.ts";
import { WorkoutRow } from "./WorkoutRow.tsx";

export function WorkoutList({
  workouts,
  today,
  onOpen,
}: {
  workouts: readonly WorkoutView[];
  today: string;
  onOpen: (workout: WorkoutView) => void;
}) {
  return (
    <ul className="flex flex-col">
      {workouts.map((workout) => (
        <WorkoutRow key={workout.id} workout={workout} today={today} onOpen={onOpen} />
      ))}
    </ul>
  );
}
