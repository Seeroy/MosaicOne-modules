import { type CommandDefinition, type OwnerContext, todayIn } from "@mosaic/sdk";
import { agendaOf, type Task } from "../domain/board.ts";
import { parsePhrase } from "./command-parse.ts";
import { loadBoard } from "./load-board.ts";
import type { Services } from "./services.ts";
import { dueText, lineOf, wordsOf } from "./words.ts";

const MAX_LINES = 20;

const HINT = {
  ru: "Напишите так: /study_add Физика: задачи 4–7. В конце можно добавить «до 12.12», «к лабе», «к лекции» или «без срока»",
  en: 'Write it like this: /study_add Physics: tasks 4-7. You may end with "by 12.12", "for the lab", "for the lecture" or "no date"',
};

async function listed(
  services: Services,
  ctx: OwnerContext,
  pick: (agenda: ReturnType<typeof agendaOf>) => Task[],
): Promise<{ reply: string }> {
  const board = await loadBoard(services, ctx);
  const tasks = pick(agendaOf(board));
  const words = wordsOf(ctx.locale);
  if (tasks.length === 0) return { reply: words.nothing };
  const lines = tasks
    .slice(0, MAX_LINES)
    .map((task) => `• ${lineOf(board, task)} (${dueText(task, words)})`);
  if (tasks.length > MAX_LINES) lines.push(words.more(tasks.length - MAX_LINES));
  return { reply: lines.join("\n") };
}

/** The bot commands `/study_add`, `/study_tasks` and `/study_debts`, all without a model */
export function studyCommands(services: Services): CommandDefinition[] {
  return [
    {
      name: "add",
      description: {
        ru: "Записать задание: /study_add Физика: задачи 4–7",
        en: "Note homework: /study_add Physics: tasks 4-7",
      },
      run: async ({ args, ctx }) => {
        const phrase = parsePhrase(args, todayIn(ctx.timeZone, services.now()));
        if (!phrase) return { reply: ctx.locale === "en" ? HINT.en : HINT.ru };
        return { tool: "study.add_homework", input: { ...phrase } };
      },
    },
    {
      name: "tasks",
      description: { ru: "Что задано и к какому сроку", en: "What is due and when" },
      run: ({ ctx }) =>
        listed(services, ctx, (agenda) => [
          ...agenda.debts,
          ...agenda.upcoming,
          ...agenda.waiting,
          ...agenda.undated,
        ]),
    },
    {
      name: "debts",
      description: { ru: "Долги по учёбе", en: "Overdue study work" },
      run: ({ ctx }) => listed(services, ctx, (agenda) => agenda.debts),
    },
  ];
}
