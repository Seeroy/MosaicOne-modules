import { type CommandDefinition, todayIn } from "@mosaic/sdk";
import { parseWorkout } from "../domain/parse/parse.ts";
import { shiftDay, weekStart } from "../shared/days.ts";
import { MAX_NOTE } from "../shared/limits.ts";
import { titleOf } from "./present.ts";
import type { Services } from "./services.ts";
import { dayMonth, wordsOf } from "./words.ts";

const MAX_LINES = 20;

/** The bot commands `/sport_log` and `/sport_week`, both without a model */
export function sportCommands(services: Services): CommandDefinition[] {
  return [
    {
      name: "log",
      description: {
        ru: "Записать тренировку: /sport_log присед 5 по 5 на 80",
        en: "Log a workout: /sport_log squat 5x5 80 kg",
      },
      run: async ({ args, ctx }) => {
        const today = todayIn(ctx.timeZone, services.now());
        const { fields, unparsed } = parseWorkout(args, { today, locale: ctx.locale });
        if (fields.exercises.length === 0) return { reply: wordsOf(ctx.locale).logHint };
        // what the code could not read goes along, so nothing told is lost
        const note = unparsed.join(", ").slice(0, MAX_NOTE);
        const input = { ...fields, ...(note && { note }) };
        return { tool: "sport.log_workout", input: JSON.parse(JSON.stringify(input)) };
      },
    },
    {
      name: "week",
      description: { ru: "Тренировки этой недели", en: "Workouts of this week" },
      run: async ({ ctx }) => {
        const words = wordsOf(ctx.locale);
        const from = weekStart(todayIn(ctx.timeZone, services.now()));
        const found = await services.workouts.list(ctx.userId, { from, to: shiftDay(from, 7) });
        if (found.length === 0) return { reply: words.nothing };
        const lines = found
          .toReversed()
          .slice(0, MAX_LINES)
          .map(
            (workout) =>
              `• ${dayMonth(workout.date)}${workout.time ? ` ${workout.time}` : ""}: ${titleOf(workout, ctx.locale)} (${words.statuses[workout.status]})`,
          );
        return { reply: [words.weekHead(from), ...lines].join("\n") };
      },
    },
  ];
}
