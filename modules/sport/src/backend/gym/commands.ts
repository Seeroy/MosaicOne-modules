import type { CommandDefinition, CommandResult, OwnerContext } from "@mosaic/sdk";
import { byEnd, isCurrent } from "../../domain/gym/state.ts";
import { shiftDay } from "../../shared/days.ts";
import { SportError } from "../errors.ts";
import { daysText, visitsText } from "../../shared/gym/format.ts";
import { heldBy, todayOf } from "./actions/held.ts";
import { readWords } from "./actions/read-words.ts";
import { planVisit } from "./actions/visits.ts";
import type { Services } from "../services.ts";
import { gymWordsOf, longDay } from "./words.ts";

const DAY_WORDS = [
  [/(?<!\p{L})(позавчера|day before yesterday)(?!\p{L})/iu, 2],
  [/(?<!\p{L})(вчера|yesterday)(?!\p{L})/iu, 1],
  [/(?<!\p{L})(сегодня|today)(?!\p{L})/iu, 0],
] as const;

/** the day named in the words, and the words without it */
export function dayIn(text: string, today: string): { date: string; rest: string } {
  for (const [pattern, back] of DAY_WORDS) {
    if (!pattern.test(text)) continue;
    const rest = text
      .replace(pattern, " ")
      .replace(/\s+/g, " ")
      .replace(/^[\s,.]+|[\s,.]+$/g, "");
    return { date: shiftDay(today, -back), rest };
  }
  return { date: today, rest: text.trim() };
}

async function visitCommand(
  services: Services,
  args: string,
  ctx: OwnerContext,
): Promise<CommandResult> {
  const words = gymWordsOf(ctx.locale);
  const { date, rest } = dayIn(args, todayOf(services, ctx));
  try {
    if (rest === "") {
      await planVisit(services, ctx, { date });
      return { tool: "sport.check_in", input: { date } };
    }
    const { workout } = readWords(services, ctx, rest);
    await planVisit(services, ctx, { date, workout });
    const input = { date, workout };
    return { tool: "sport.log_visit", input: JSON.parse(JSON.stringify(input)) };
  } catch (error: unknown) {
    if (!(error instanceof SportError)) throw error;
    if (error.code === "SPORT_ALREADY_VISITED") return { reply: words.alreadyMarked(date) };
    if (error.code === "SPORT_NOT_UNDERSTOOD") return { reply: words.notUnderstood };
    return { reply: words.commandHint };
  }
}

async function statusCommand(services: Services, ctx: OwnerContext): Promise<CommandResult> {
  const words = gymWordsOf(ctx.locale);
  const current = (await heldBy(services, ctx)).filter(isCurrent).toSorted(byEnd);
  if (current.length === 0) return { reply: words.nothing };
  const lines = current.map(({ membership, state }) => {
    const parts = [
      words.statuses[state.status],
      state.left === null ? null : visitsText(state.left, ctx.locale),
      state.end === null
        ? null
        : `${longDay(state.end, ctx.locale)} (${daysText(state.daysLeft ?? 0, ctx.locale)})`,
    ];
    return `• ${membership.club}: ${parts.filter(Boolean).join(", ")}`;
  });
  return { reply: lines.join("\n") };
}

/** The bot commands `/sport_visit` and `/sport_pass`, both without a model */
export function gymCommands(services: Services): CommandDefinition[] {
  return [
    {
      name: "visit",
      description: {
        ru: "Отметить зал: /sport_visit вчера присед 5 по 5 на 80",
        en: "Mark the gym: /sport_visit yesterday squat 5x5 80 kg",
      },
      run: ({ args, ctx }) => visitCommand(services, args, ctx),
    },
    {
      name: "pass",
      description: { ru: "Что осталось в абонементе", en: "What is left of the membership" },
      run: ({ ctx }) => statusCommand(services, ctx),
    },
  ];
}
