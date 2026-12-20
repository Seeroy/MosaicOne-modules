import type { BriefProvider } from "@mosaic/sdk";
import type { Workout } from "../domain/model.ts";
import { titleOf } from "./present.ts";
import type { Services } from "./services.ts";
import { wordsOf } from "./words.ts";

const MAX_ACTIONS = 2;

const whenOf = (workout: Workout, locale: string): string =>
  [workout.time, titleOf(workout, locale)].filter(Boolean).join(" ");

/** the morning names today's plan and what was never marked, the evening offers to tick today off */
export function sportBrief(services: Services): BriefProvider {
  return async ({ userId, edition, date, locale }) => {
    const planned = (await services.workouts.list(userId, { status: "planned" })).toReversed();
    const today = planned.filter((workout) => workout.date === date);
    const words = wordsOf(locale);
    const lines =
      edition === "morning"
        ? today.map((workout) => words.today(whenOf(workout, locale)))
        : today.map((workout) => words.stillOpen(whenOf(workout, locale)));
    const overdue = planned.filter((workout) => workout.date < date).length;
    if (edition === "morning" && overdue > 0) lines.push(words.notMarked(overdue));
    if (lines.length === 0) return [];
    const ticks =
      edition === "evening"
        ? today.slice(0, MAX_ACTIONS).map((workout) => ({
            label: words.didIt(titleOf(workout, locale)).slice(0, 60),
            tool: "sport.complete_workout",
            input: { id: workout.id },
          }))
        : [];
    return [
      {
        title: words.module,
        lines,
        actions: [...ticks, { label: words.open, navigate: "/m/sport" }],
      },
    ];
  };
}
