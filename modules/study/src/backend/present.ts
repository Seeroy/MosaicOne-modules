import { type Board, isDebt, type Lab, type ResolvedHomework, type Task } from "../domain/board.ts";
import type { Lesson } from "../domain/lessons.ts";
import type { FileView, HomeworkView, LabView, LessonView, TaskView } from "../shared/contract.ts";

export const subjectName = (board: Board, id: string): string =>
  board.subjects.find((subject) => subject.id === id)?.name ?? "";

export const filesAt = (
  board: Board,
  place: { subjectId?: string; labId?: string; homeworkId?: string },
): FileView[] =>
  board.files
    .filter((file) =>
      place.labId !== undefined
        ? file.labId === place.labId
        : place.homeworkId !== undefined
          ? file.homeworkId === place.homeworkId
          : file.subjectId === place.subjectId && file.labId === null && file.homeworkId === null,
    )
    .map(({ id, artifactId, name, role }) => ({ id, artifactId, name, role }));

export const labView = (board: Board, lab: Lab): LabView => ({
  type: "lab",
  id: lab.id,
  subjectId: lab.subjectId,
  subject: subjectName(board, lab.subjectId),
  title: lab.title,
  status: lab.status,
  dueOn: lab.dueOn,
  note: lab.note,
  submittedOn: lab.submittedOn,
  debt: isDebt({ type: "lab", lab }, board.today),
  files: filesAt(board, { labId: lab.id }),
});

export const homeworkView = (board: Board, homework: ResolvedHomework): HomeworkView => ({
  type: "homework",
  id: homework.id,
  subjectId: homework.subjectId,
  subject: subjectName(board, homework.subjectId),
  text: homework.text,
  mode: homework.mode,
  dueOn: homework.dueOn,
  after: homework.after,
  lessonKind: homework.lessonKind,
  due: homework.due,
  done: homework.done,
  debt: isDebt({ type: "homework", homework }, board.today),
  files: filesAt(board, { homeworkId: homework.id }),
});

export const taskView = (board: Board, task: Task): TaskView =>
  task.type === "lab" ? labView(board, task.lab) : homeworkView(board, task.homework);

export const lessonView = (board: Board, lesson: Lesson): LessonView => ({
  ...lesson,
  subject: subjectName(board, lesson.subjectId),
});
