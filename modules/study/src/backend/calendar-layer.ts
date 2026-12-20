import { type CalendarLayer, type CalendarLayerItem, refType, utcToLocal } from "@mosaic/sdk";
import {
  type Board,
  dueDateOf,
  idOf,
  isOpen,
  subjectOf,
  type Task,
  tasksOf,
} from "../domain/board.ts";
import { setHomeworkDone } from "./actions/homework.ts";
import { setLab } from "./actions/labs.ts";
import { mirroredIds } from "./actions/mirror.ts";
import { loadBoard } from "./load-board.ts";
import { MODULE_ID } from "./module.ts";
import { subjectName } from "./present.ts";
import type { Services } from "./services.ts";
import { titleOf, wordsOf } from "./words.ts";

function itemOf(board: Board, task: Task, date: string, locale: string): CalendarLayerItem {
  const words = wordsOf(locale);
  const id = idOf(task);
  const kind = task.type === "homework" ? words.homework : words.lab;
  return {
    id,
    title: `${kind} · ${subjectName(board, subjectOf(task))}: ${titleOf(task)}`,
    start: date,
    end: date,
    allDay: true,
    done: !isOpen(task),
    ref: { type: refType(MODULE_ID, task.type), id },
  };
}

/** The deadlines as all-day items with a tick; the date of homework "to the next lesson" follows it */
export function deadlineLayer(services: Services): CalendarLayer {
  return {
    id: "deadlines",
    title: { ru: "Сроки по учёбе", en: "Study deadlines" },
    load: async ({ userId, from, to, timeZone, locale }) => {
      const board = await loadBoard(services, { userId, timeZone, locale });
      const first = utcToLocal(new Date(from), timeZone).slice(0, 10);
      const end = utcToLocal(new Date(to), timeZone);
      // the layer of tasks shows these
      const mirrored = await mirroredIds(services, userId);
      return tasksOf(board).flatMap((task) => {
        if (mirrored.has(idOf(task))) return [];
        const date = dueDateOf(task);
        // `to` is not included, a midnight ends the day before it
        const within = date !== null && date >= first && `${date}T00:00` < end;
        return within ? [itemOf(board, task, date, locale)] : [];
      });
    },
    complete: async ({ userId, itemId, done, timeZone }) => {
      // the layer is not told the language, nothing written here depends on it
      const who = { userId, timeZone, locale: "ru" };
      const lab = await services.labs.get(userId, itemId);
      if (!lab) {
        await setHomeworkDone(services, who, itemId, done);
        return;
      }
      const status = done ? "submitted" : (lab.previousStatus ?? "ready");
      await setLab(services, who, { id: itemId, status });
    },
  };
}
