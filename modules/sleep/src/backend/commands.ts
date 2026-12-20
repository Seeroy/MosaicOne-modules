import { type CommandDefinition, todayIn } from "@mosaic/sdk";
import { z } from "zod";
import { parseNight } from "../domain/parse-text.ts";
import { MAX_TEXT } from "../shared/limits.ts";
import { latestNight } from "./actions/nights.ts";
import { adviceTonight } from "./actions/tonight.ts";
import type { Services } from "./services.ts";
import { adviceLines, hoursOf, nightLine, nightName, wordsOf } from "./words.ts";

const JsonInput = z.record(z.string(), z.json());

/** The bot commands `/sleep_log`, `/sleep_night` and `/sleep_tonight`, all without a model */
export function sleepCommands(services: Services): CommandDefinition[] {
  return [
    {
      name: "log",
      description: {
        ru: "Записать сон: /sleep_log 23:30 7:15 4/5",
        en: "Log a night: /sleep_log 23:30 7:15 4/5",
      },
      run: async ({ args, ctx }) => {
        const words = wordsOf(ctx.locale);
        const { fields, unread } = parseNight(
          args.slice(0, MAX_TEXT),
          todayIn(ctx.timeZone, services.now()),
        );
        const told =
          fields.asleepMinutes != null ||
          fields.bedTime != null ||
          fields.wakeTime != null ||
          fields.feeling != null;
        // a line half understood is not written, so nothing is silently lost
        if (unread.length > 0) {
          return { reply: `${words.unread(unread.join("; "))}\n${words.logHint}` };
        }
        if (!told) return { reply: words.logHint };
        return { tool: "sleep.log", input: JsonInput.parse(fields) };
      },
    },
    {
      name: "night",
      description: { ru: "Последняя записанная ночь", en: "The latest night written down" },
      run: async ({ ctx }) => {
        const words = wordsOf(ctx.locale);
        const found = await latestNight(
          services,
          ctx.userId,
          todayIn(ctx.timeZone, services.now()),
        );
        if (!found) return { reply: words.nothing };
        const head = [nightName(found.date, ctx.timeZone, ctx.locale), hoursOf(found)]
          .filter(Boolean)
          .join(", ");
        return { reply: `${head}\n${nightLine(found, ctx.locale)}` };
      },
    },
    {
      name: "tonight",
      description: { ru: "Когда лечь сегодня", en: "When to go to bed tonight" },
      run: async ({ ctx }) => ({
        reply: adviceLines(await adviceTonight(services, ctx), ctx.locale).join("\n"),
      }),
    },
  ];
}
