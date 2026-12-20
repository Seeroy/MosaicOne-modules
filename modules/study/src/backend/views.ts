import { defineView, type Translate, type UiNode, type ViewDefinition } from "@mosaic/sdk";
import { z } from "zod";
import {
  agendaOf,
  type Board,
  idOf,
  isDebt,
  progressOf,
  subjectOf,
  type Task,
} from "../domain/board.ts";
import { loadBoard } from "./load-board.ts";
import { subjectName } from "./present.ts";
import type { Services } from "./services.ts";
import { dueText, titleOf, wordsOf } from "./words.ts";

const MAX_ROWS = 8;

const rowOf = (board: Board, task: Task, locale: string, t: Translate): UiNode => {
  const debt = isDebt(task, board.today);
  const id = idOf(task);
  return {
    type: "row",
    icon: task.type === "homework" ? "notebook" : "file",
    title: titleOf(task),
    note: subjectName(board, subjectOf(task)),
    meta: dueText(task, wordsOf(locale)),
    to: `/m/study/${id}`,
    ...(debt && { tone: "down" }),
    ...(task.type === "homework" && {
      actions: [
        {
          type: "button",
          label: t("view.done"),
          action: { tool: "study.complete_homework", input: { id } },
        },
      ],
    }),
  };
};

interface Loaded {
  board: Board;
  locale: string;
}

export function studyViews(services: Services): ViewDefinition[] {
  const load = async ({ ctx }: { ctx: Parameters<typeof loadBoard>[1] }): Promise<Loaded> => ({
    board: await loadBoard(services, ctx),
    locale: ctx.locale,
  });

  const due = defineView({
    id: "study.due",
    title: { ru: "Сроки по учёбе", en: "Study deadlines" },
    params: z.object({}),
    widget: { kind: "list", maxItems: MAX_ROWS },
    load,
    render: ({ board, locale }, t): UiNode => {
      const agenda = agendaOf(board);
      const tasks = [...agenda.debts, ...agenda.upcoming, ...agenda.waiting].slice(0, MAX_ROWS);
      return {
        type: "card",
        title: t("view.title"),
        ...(agenda.debts.length > 0 && { sub: t("view.debts", { n: agenda.debts.length }) }),
        children: [
          tasks.length === 0
            ? { type: "empty", title: t("view.empty"), icon: "check-circle" }
            : { type: "list", items: tasks.map((task) => rowOf(board, task, locale, t)) },
        ],
        footer: { type: "link", label: t("view.open"), to: "/m/study" },
      };
    },
  });

  const progress = defineView({
    id: "study.progress",
    title: { ru: "Лабораторные по предметам", en: "Labs by subject" },
    params: z.object({}),
    widget: { kind: "list", maxItems: MAX_ROWS },
    load,
    render: ({ board }, t): UiNode => {
      const subjects = board.subjects
        .filter((subject) => !subject.archived)
        .map((subject) => ({ subject, ...progressOf(board.labs, subject.id) }))
        .filter((item) => item.total > 0);
      return {
        type: "card",
        title: t("view.progress"),
        children: [
          subjects.length === 0
            ? { type: "empty", title: t("view.noLabs"), icon: "file" }
            : {
                type: "list",
                items: subjects.map(({ subject, submitted, total }) => ({
                  type: "row",
                  title: subject.name,
                  meta: t("view.submitted", { done: submitted, total }),
                  to: `/m/study/subjects/${subject.id}`,
                  ...(submitted === total && { tone: "up" }),
                })),
              },
        ],
        footer: { type: "link", label: t("view.open"), to: "/m/study/subjects" },
      };
    },
  });

  return [due, progress];
}
