import type { TaskView } from "../../shared/contract.ts";
import { TaskRow } from "./TaskRow.tsx";

export function TaskList({
  tasks,
  today,
  onOpen,
}: {
  tasks: readonly TaskView[];
  today: string;
  onOpen: (id: string) => void;
}) {
  return (
    <ul className="flex flex-col gap-1">
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} today={today} onOpen={onOpen} />
      ))}
    </ul>
  );
}
