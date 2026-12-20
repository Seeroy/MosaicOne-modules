import { type AutomationDefinition, defineAutomation } from "@mosaic/sdk";
import { adviceTonight } from "./actions/tonight.ts";
import type { Services } from "./services.ts";
import { readSettings } from "./settings.ts";
import { adviceLines, wordsOf } from "./words.ts";

/** the evening advice, counted by code: by default only before a morning that starts early */
export const eveningAdvice = (services: Services): AutomationDefinition =>
  defineAutomation({
    key: "bedtime",
    title: { ru: "Подсказать вечером, когда лечь", en: "Say in the evening when to go to bed" },
    trigger: { cron: "0 20 * * *", timeZone: "user" },
    run: async ({ ctx }) => {
      const settings = await readSettings(services.ctx);
      if (settings.eveningAdvice === "off") return { sent: false };
      const advice = await adviceTonight(services, ctx);
      if (settings.eveningAdvice === "early" && !advice.early) return { sent: false };
      const words = wordsOf(ctx.locale);
      const [title = words.module, ...rest] = adviceLines(advice, ctx.locale);
      await services.ctx.notify.send({
        userId: ctx.userId,
        title,
        ...(rest.length > 0 && { body: rest.join("\n") }),
        // a second run of the same evening rewrites the message
        key: `bedtime:${advice.date}`,
        actions: [{ label: words.open, navigate: "/m/sleep" }],
      });
      return { sent: true };
    },
  });
