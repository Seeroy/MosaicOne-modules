import {
  clipLine,
  type LinkableKind,
  type LinkableRecord,
  type OwnerContext,
  uuidsOf,
} from "@mosaic/sdk";
import { type Board, idOf, isOpen, subjectOf, type Task } from "../domain/board.ts";
import { holds } from "../shared/names.ts";
import { allTasks } from "./actions/items.ts";
import { loadBoard } from "./load-board.ts";
import { subjectName } from "./present.ts";
import type { Services } from "./services.ts";
import { dueText, titleOf, wordsOf } from "./words.ts";

const SUBTITLE = 120;

const taskRecord = (board: Board, task: Task, locale: string): LinkableRecord => ({
  id: idOf(task),
  title: clipLine(titleOf(task), SUBTITLE),
  subtitle: `${subjectName(board, subjectOf(task))} · ${
    isOpen(task) ? dueText(task, wordsOf(locale)) : wordsOf(locale).done
  }`,
  muted: !isOpen(task),
});

const subjectRecord = (subject: Board["subjects"][number]): LinkableRecord => ({
  id: subject.id,
  title: subject.name,
  subtitle: subject.teacher,
  muted: subject.archived,
});

function subjects(services: Services): LinkableKind {
  return {
    entity: "subject",
    title: { ru: "Предмет", en: "Subject" },
    icon: "notebook",
    resolve: async ({ userId, ids }) => {
      const wanted = new Set(uuidsOf(ids));
      return (await services.subjects.list(userId))
        .filter((item) => wanted.has(item.id))
        .map(subjectRecord);
    },
    // closed subjects are found only by their words
    search: async ({ userId, query, limit }) =>
      (await services.subjects.list(userId))
        .filter((item) =>
          query.trim() ? holds(`${item.name} ${item.teacher}`, query) : !item.archived,
        )
        .slice(0, limit)
        .map(subjectRecord),
  };
}

function work(services: Services, kind: Task["type"]): LinkableKind {
  const read = async (who: OwnerContext) => {
    const board = await loadBoard(services, who);
    return { board, tasks: allTasks(board).filter((task) => task.type === kind) };
  };
  return {
    entity: kind,
    title:
      kind === "lab"
        ? { ru: "Лабораторная", en: "Lab" }
        : { ru: "Домашнее задание", en: "Homework" },
    icon: kind === "lab" ? "pencil" : "note",
    resolve: async ({ ids, ...who }) => {
      const wanted = new Set(uuidsOf(ids));
      if (wanted.size === 0) return [];
      const { board, tasks } = await read(who);
      return tasks
        .map((task) => taskRecord(board, task, who.locale))
        .filter((record) => wanted.has(record.id));
    },
    // open work first, the newest first within it
    search: async ({ query, limit, ...who }) => {
      const { board, tasks } = await read(who);
      return tasks
        .filter((task) => holds(`${titleOf(task)} ${subjectName(board, subjectOf(task))}`, query))
        .toReversed()
        .toSorted((a, b) => Number(!isOpen(a)) - Number(!isOpen(b)))
        .slice(0, limit)
        .map((task) => taskRecord(board, task, who.locale));
    },
  };
}

/** Subjects, labs and homework the owner may link to records of any module */
export const linkableStudy = (services: Services): LinkableKind[] => [
  subjects(services),
  work(services, "lab"),
  work(services, "homework"),
];
