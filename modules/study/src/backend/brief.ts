import type { BriefProvider } from "@mosaic/sdk";
import { agendaOf, dueDateOf, idOf, type Task } from "../domain/board.ts";
import { mirroredIds } from "./actions/mirror.ts";
import { loadBoard } from "./load-board.ts";
import type { Services } from "./services.ts";
import { lineOf, wordsOf } from "./words.ts";

const MAX_DEBTS = 6;

/** the morning names the debts and what is due today, a day with neither stays quiet */
export function studyBrief(services: Services): BriefProvider {
  return async ({ edition, userId, locale, timeZone }) => {
    if (edition !== "morning") return [];
    const board = await loadBoard(services, { userId, locale, timeZone });
    const mirrored = await mirroredIds(services, userId);
    // the dated work shown in tasks is in the brief of tasks
    const own = (task: Task): boolean => dueDateOf(task) === null || !mirrored.has(idOf(task));
    const agenda = agendaOf(board);
    const debts = agenda.debts.filter(own);
    const today = agenda.upcoming.filter((task) => dueDateOf(task) === board.today && own(task));
    const words = wordsOf(locale);
    const lines: string[] = [];
    if (debts.length > 0) {
      lines.push(words.debts(debts.length));
      lines.push(...debts.slice(0, MAX_DEBTS).map((task) => lineOf(board, task)));
      if (debts.length > MAX_DEBTS) lines.push(words.more(debts.length - MAX_DEBTS));
    }
    for (const task of today) lines.push(words.dueToday(lineOf(board, task)));
    if (lines.length === 0) return [];
    return [{ title: words.module, lines, actions: [{ label: words.open, navigate: "/m/study" }] }];
  };
}
