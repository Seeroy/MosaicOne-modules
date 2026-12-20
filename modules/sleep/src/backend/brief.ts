import { addDays, type BriefProvider, todayIn } from "@mosaic/sdk";
import { latestNight } from "./actions/nights.ts";
import { adviceTonight } from "./actions/tonight.ts";
import type { Services } from "./services.ts";
import { adviceLines, nightLine, wordsOf } from "./words.ts";

/** how long without a night before the evening brief stops mentioning sleep */
const QUIET_AFTER = 7;

/** the morning tells how the night was, the evening when to go to bed; both counted by code */
export function sleepBrief(services: Services): BriefProvider {
  return async (request) => {
    const { edition, date, locale, userId } = request;
    const words = wordsOf(locale);
    const latest = await latestNight(services, userId, date);
    let lines: string[] = [];
    if (edition === "morning") {
      if (latest?.date === date) lines = [nightLine(latest, locale)];
    } else if (date === todayIn(request.timeZone, services.now())) {
      const advice = await adviceTonight(services, request);
      const kept = latest !== null && latest.date >= addDays(date, -QUIET_AFTER);
      if (kept || advice.early) lines = adviceLines(advice, locale);
    }
    if (lines.length === 0) return [];
    return [{ title: words.module, lines, actions: [{ label: words.open, navigate: "/m/sleep" }] }];
  };
}
