import type { LabStatus } from "../shared/states.ts";
import type { Due, DueRule } from "./due.ts";
import type { Lesson } from "./lessons.ts";

export interface Subject {
  id: string;
  name: string;
  teacher: string;
  aliases: string[];
  archived: boolean;
}

export interface Attachment {
  id: string;
  subjectId: string;
  labId: string | null;
  homeworkId: string | null;
  role: "material" | "assignment" | "report";
  artifactId: string;
  name: string;
}

export interface Lab {
  id: string;
  subjectId: string;
  title: string;
  status: LabStatus;
  dueOn: string | null;
  note: string;
  submittedOn: string | null;
}

export interface Homework extends DueRule {
  id: string;
  text: string;
  done: boolean;
  /** the day it was done on time for, kept from the moment it was done */
  doneDue: string | null;
  /** the moment it was done, as ISO */
  doneAt: string | null;
}

export interface ResolvedHomework extends Homework {
  due: Due | null;
}

/** Everything of one owner as of one day, the schedule applied */
export interface Board {
  today: string;
  subjects: Subject[];
  labs: Lab[];
  homework: ResolvedHomework[];
  lessons: Lesson[];
  files: Attachment[];
}

export type Task = { type: "homework"; homework: ResolvedHomework } | { type: "lab"; lab: Lab };

export const idOf = (task: Task): string =>
  task.type === "homework" ? task.homework.id : task.lab.id;

export const subjectOf = (task: Task): string =>
  task.type === "homework" ? task.homework.subjectId : task.lab.subjectId;

export const dueDateOf = (task: Task): string | null =>
  task.type === "homework" ? (task.homework.due?.date ?? null) : task.lab.dueOn;

export const isOpen = (task: Task): boolean =>
  task.type === "homework" ? !task.homework.done : task.lab.status !== "submitted";

/** past its date, or sent back to be redone */
export function isDebt(task: Task, today: string): boolean {
  if (!isOpen(task)) return false;
  if (task.type === "lab" && task.lab.status === "rework") return true;
  const date = dueDateOf(task);
  return date !== null && date < today;
}

const byDue = (a: Task, b: Task): number =>
  (dueDateOf(a) ?? "9999").localeCompare(dueDateOf(b) ?? "9999") || idOf(a).localeCompare(idOf(b));

/** the work of the subjects that are not archived */
export function tasksOf(board: Board): Task[] {
  const shown = new Set(board.subjects.filter((item) => !item.archived).map((item) => item.id));
  const tasks: Task[] = [
    ...board.homework.map((homework): Task => ({ type: "homework", homework })),
    ...board.labs.map((lab): Task => ({ type: "lab", lab })),
  ];
  return tasks.filter((task) => shown.has(subjectOf(task))).toSorted(byDue);
}

export interface Agenda {
  debts: Task[];
  /** open with a date from today on */
  upcoming: Task[];
  /** homework for a lesson the schedule does not know yet */
  waiting: Task[];
  /** homework without a date and labs being worked on without one */
  undated: Task[];
}

export function agendaOf(board: Board): Agenda {
  const agenda: Agenda = { debts: [], upcoming: [], waiting: [], undated: [] };
  for (const task of tasksOf(board).filter(isOpen)) {
    if (isDebt(task, board.today)) agenda.debts.push(task);
    else if (dueDateOf(task) !== null) agenda.upcoming.push(task);
    else if (task.type === "homework") {
      (task.homework.mode === "next_lesson" ? agenda.waiting : agenda.undated).push(task);
    } else if (task.lab.status !== "not_started") agenda.undated.push(task);
  }
  return agenda;
}

export const debtsOf = (board: Board): Task[] => agendaOf(board).debts;

export interface Progress {
  submitted: number;
  total: number;
}

export function progressOf(labs: readonly Lab[], subjectId: string): Progress {
  const own = labs.filter((lab) => lab.subjectId === subjectId);
  return { submitted: own.filter((lab) => lab.status === "submitted").length, total: own.length };
}

export const nextLessonOf = (board: Board, subjectId: string): Lesson | null =>
  board.lessons.find((lesson) => lesson.subjectId === subjectId && lesson.date >= board.today) ??
  null;

export interface Eve {
  /** what is due on the day */
  due: Task[];
  /** finished labs that a lab lesson of the day could take */
  ready: Lab[];
}

/** what the evening before `day` is worth a word about */
export function eveOf(board: Board, day: string): Eve {
  const open = tasksOf(board).filter(isOpen);
  const due = open.filter((task) => dueDateOf(task) === day);
  const withLab = new Set(
    board.lessons
      .filter((lesson) => lesson.date === day && lesson.kind === "lab")
      .map((lesson) => lesson.subjectId),
  );
  const ready = open.flatMap((task) =>
    task.type === "lab" &&
    task.lab.status === "ready" &&
    task.lab.dueOn !== day &&
    withLab.has(task.lab.subjectId)
      ? [task.lab]
      : [],
  );
  return { due, ready };
}
