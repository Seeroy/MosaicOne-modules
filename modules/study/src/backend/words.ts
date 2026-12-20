import { clipLine } from "@mosaic/sdk";
import type { Board, Task } from "../domain/board.ts";
import { dueDateOf, subjectOf } from "../domain/board.ts";
import { subjectName } from "./present.ts";

const MAX_LINE = 200;

export const dayMonth = (date: string): string => `${date.slice(8, 10)}.${date.slice(5, 7)}`;

const WORDS = {
  ru: {
    module: "Учёба",
    labNumber: (n: number): string => `Лабораторная ${n}`,
    classNote: (subject: string, day: string): string => `${subject}, пара ${day}`,
    homework: "ДЗ",
    lab: "Лаба",
    rework: "на доработке",
    until: (date: string): string => `к ${date}`,
    waiting: "ждёт пару",
    noDate: "без срока",
    debts: (n: number): string => `Долгов: ${n}`,
    dueToday: (what: string): string => `Сегодня: ${what}`,
    more: (n: number): string => `и ещё ${n}`,
    eveTitle: (subjects: string): string => `Завтра сдавать: ${subjects}`,
    eveReady: (subjects: string): string => `Завтра лабораторная: ${subjects}`,
    ready: "готова, можно сдать",
    open: "Открыть",
    done: "Сделано",
    nothing: "Долгов и сроков нет",
    removeHomework: (what: string): string => `Удалить задание «${what}»`,
    removeLab: (what: string): string => `Удалить лабораторную «${what}»`,
    removeSubject: (name: string, labs: number, homework: number): string =>
      `Удалить предмет «${name}»: лабораторных ${labs}, заданий ${homework}. Файлы останутся в «Артефактах»`,
    mergeSubjects: (from: string, into: string): string =>
      `Перенести всё из «${from}» в «${into}» и удалить «${from}»`,
    removeSource: (label: string): string => `Убрать пары, присланные пакетом «${label}»`,
  },
  en: {
    module: "Study",
    labNumber: (n: number): string => `Lab ${n}`,
    classNote: (subject: string, day: string): string => `${subject}, class ${day}`,
    homework: "Homework",
    lab: "Lab",
    rework: "to be redone",
    until: (date: string): string => `by ${date}`,
    waiting: "waiting for a lesson",
    noDate: "no date",
    debts: (n: number): string => `Overdue: ${n}`,
    dueToday: (what: string): string => `Today: ${what}`,
    more: (n: number): string => `and ${n} more`,
    eveTitle: (subjects: string): string => `Due tomorrow: ${subjects}`,
    eveReady: (subjects: string): string => `Lab class tomorrow: ${subjects}`,
    ready: "ready to hand in",
    open: "Open",
    done: "Done",
    nothing: "Nothing overdue or coming",
    removeHomework: (what: string): string => `Delete the homework "${what}"`,
    removeLab: (what: string): string => `Delete the lab "${what}"`,
    removeSubject: (name: string, labs: number, homework: number): string =>
      `Delete the subject "${name}": ${labs} labs, ${homework} homework. Files stay in Artifacts`,
    mergeSubjects: (from: string, into: string): string =>
      `Move everything of "${from}" into "${into}" and delete "${from}"`,
    removeSource: (label: string): string => `Remove the lessons pushed by "${label}"`,
  },
};

export type Words = (typeof WORDS)["ru"];

export const wordsOf = (locale: string): Words => (locale === "en" ? WORDS.en : WORDS.ru);

export const titleOf = (task: Task): string =>
  task.type === "homework" ? task.homework.text : task.lab.title;

/** "Физика · задачи 4-7", one line of a message */
export const lineOf = (board: Board, task: Task): string =>
  clipLine(`${subjectName(board, subjectOf(task))} · ${titleOf(task)}`, MAX_LINE);

export function dueText(task: Task, words: Words): string {
  if (task.type === "lab" && task.lab.status === "rework") return words.rework;
  const date = dueDateOf(task);
  if (date !== null) return words.until(dayMonth(date));
  return task.type === "homework" && task.homework.mode === "next_lesson"
    ? words.waiting
    : words.noDate;
}
