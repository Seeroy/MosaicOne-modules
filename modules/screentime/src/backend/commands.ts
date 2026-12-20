import { addDays, type CommandDefinition, todayIn } from "@mosaic/sdk";
import { parseUsage } from "../domain/parse-text.ts";
import { formatMinutes } from "../shared/duration.ts";
import { MAX_TEXT } from "../shared/limits.ts";
import { rememberOwner } from "./owner.ts";
import { overview } from "./overview.ts";
import type { Services } from "./services.ts";
import { dayMonth, sliceName, wordsOf } from "./words.ts";

/** The bot commands `/screentime_log` and `/screentime_day`, both without a model */
export function screenCommands(services: Services): CommandDefinition[] {
  return [
    {
      name: "log",
      description: {
        ru: "Записать экранное время: /screentime_log youtube 1ч 20м, telegram 40м",
        en: "Log screen time: /screentime_log youtube 1h 20m, telegram 40m",
      },
      run: async ({ args, ctx }) => {
        await rememberOwner(services, ctx);
        const words = wordsOf(ctx.locale);
        const today = todayIn(ctx.timeZone, services.now());
        const parsed = parseUsage(args.slice(0, MAX_TEXT), today);
        if (parsed.items.length === 0 && parsed.totalMinutes === null) {
          return { reply: words.logHint };
        }
        // a line half understood is not written, so nothing is silently lost
        if (parsed.unread.length > 0) {
          return { reply: `${words.unread(parsed.unread.join("; "))}\n${words.logHint}` };
        }
        return {
          tool: "screentime.log",
          input: {
            date: parsed.date,
            ...(parsed.device && { device: parsed.device }),
            ...(parsed.totalMinutes !== null && { totalMinutes: parsed.totalMinutes }),
            items: parsed.items,
          },
        };
      },
    },
    {
      name: "day",
      description: { ru: "Экранное время за последний день", en: "Screen time of the latest day" },
      run: async ({ ctx }) => {
        const words = wordsOf(ctx.locale);
        const today = todayIn(ctx.timeZone, services.now());
        const date = await services.usage.latest(ctx.userId, today);
        if (date === null || date < addDays(today, -1)) return { reply: words.nothing };
        const found = await overview(services, ctx, { period: "day", date });
        const time = (minutes: number) => formatMinutes(minutes, ctx.locale);
        return {
          reply: [
            words.atScreen(date === today ? words.today : dayMonth(date), time(found.total)),
            ...found.shares.map(
              (share) =>
                `• ${sliceName(share.key, found.categories, ctx.locale)}: ${time(share.minutes)}`,
            ),
          ].join("\n"),
        };
      },
    },
  ];
}
