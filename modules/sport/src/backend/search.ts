import { refType, type SearchHit, type SearchProvider } from "@mosaic/sdk";
import { nameKey } from "../shared/names.ts";
import { MODULE_ID } from "./module.ts";
import { titleOf } from "./present.ts";
import type { Services } from "./services.ts";
import { dayMonth } from "./words.ts";

/** workouts by their title, note and exercises, exercises by their names; the language is not told */
export function sportSearch(services: Services): SearchProvider {
  return {
    id: "journal",
    title: "Спорт",
    search: async ({ userId, query, limit }) => {
      const asked = nameKey(query);
      if (asked === "") return [];
      const holds = (...texts: string[]): boolean => nameKey(texts.join(" ")).includes(asked);
      const [journal, exercises] = await Promise.all([
        services.workouts.list(userId),
        services.exercises.list(userId),
      ]);
      const found: SearchHit[] = exercises
        .filter((item) => holds(item.name, ...item.aliases))
        .map((item) => ({
          id: item.id,
          title: item.name,
          path: `/m/sport/progress/${item.id}`,
          ref: { type: refType(MODULE_ID, "exercise"), id: item.id },
        }));
      for (const workout of journal) {
        if (found.length >= limit) break;
        const names = workout.entries.map((entry) => entry.name);
        if (!holds(workout.title, workout.note, ...names)) continue;
        found.push({
          id: workout.id,
          title: `${titleOf(workout, "ru")}, ${dayMonth(workout.date)}`,
          ...(workout.note && { snippet: workout.note.slice(0, 160) }),
          path: `/m/sport/${workout.id}`,
          ref: { type: refType(MODULE_ID, "workout"), id: workout.id },
        });
      }
      return found.slice(0, limit);
    },
  };
}
