import {
  addDays,
  type AutomationDefinition,
  clipLine,
  defineAutomation,
  type OwnerContext,
} from "@mosaic/sdk";
import { type Board, eveOf, subjectOf } from "../domain/board.ts";
import { loadBoard } from "./load-board.ts";
import { subjectName } from "./present.ts";
import type { Services } from "./services.ts";
import { lineOf, type Words, wordsOf } from "./words.ts";

// the hub refuses a notice with a title over 300 characters or a text over 2000
const MAX_TITLE = 300;
const MAX_LINES = 8;

const named = (board: Board, ids: readonly string[]): string =>
  [...new Set(ids)].map((id) => subjectName(board, id)).join(", ");

function noticeOf(board: Board, day: string, words: Words) {
  const { due, ready } = eveOf(board, day);
  if (due.length === 0 && ready.length === 0) return null;
  const title =
    due.length > 0
      ? words.eveTitle(named(board, due.map(subjectOf)))
      : words.eveReady(
          named(
            board,
            ready.map((lab) => lab.subjectId),
          ),
        );
  const lines = [
    ...due.map((task) => lineOf(board, task)),
    ...ready.map((lab) => `${lineOf(board, { type: "lab", lab })} (${words.ready})`),
  ];
  const shown = lines.slice(0, MAX_LINES);
  if (lines.length > MAX_LINES) shown.push(words.more(lines.length - MAX_LINES));
  return { title: clipLine(title, MAX_TITLE), body: shown.join("\n") };
}

/** says in the evening what tomorrow wants; the schedule is read at that moment, so a moved lesson counts */
export async function remindOfTomorrow(
  services: Services,
  who: OwnerContext,
): Promise<{ sent: boolean }> {
  const board = await loadBoard(services, who);
  const day = addDays(board.today, 1);
  const words = wordsOf(who.locale);
  const notice = noticeOf(board, day, words);
  if (!notice) return { sent: false };
  await services.ctx.notify.send({
    userId: who.userId,
    ...notice,
    key: `eve:${day}`,
    actions: [{ label: words.open, navigate: "/m/study" }],
  });
  return { sent: true };
}

export const eveReminder = (services: Services): AutomationDefinition =>
  defineAutomation({
    key: "evening",
    title: {
      ru: "Напомнить вечером о завтрашней учёбе",
      en: "Remind in the evening of tomorrow's study",
    },
    trigger: { cron: "0 19 * * *", timeZone: "user" },
    run: ({ ctx }) => remindOfTomorrow(services, ctx),
  });
