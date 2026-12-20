import { type HttpRoute, todayIn } from "@mosaic/sdk";
import { z } from "zod";
import { DescribeBodySchema } from "../../shared/contract.ts";
import { Day, Id } from "../../shared/input.ts";
import { describeWorkout } from "../actions/describe.ts";
import { proposeWeek } from "../actions/week.ts";
import { mustWorkout } from "../actions/workouts.ts";
import { exerciseScreen, journalScreen, progressScreen } from "../overview.ts";
import { recordBook, viewOf } from "../present.ts";
import type { Services } from "../services.ts";
import { route } from "./answer.ts";

const None = z.object({});
const ById = z.object({ id: Id });
const JournalQuery = z.object({
  week: Day.optional(),
  shown: z.coerce.number().int().min(1).max(1000).optional(),
});
const ProposalQuery = z.object({ from: Day.optional() });

/** The screens only read here, and have words turned into a form; they write through the tools */
export function sportRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/journal", JournalQuery, (query, owner) => journalScreen(services, owner, query)),
    route("GET", "/workout", ById, async ({ id }, owner) => {
      const workout = await mustWorkout(services, owner.userId, id);
      const [journal, exercises] = await Promise.all([
        services.workouts.list(owner.userId),
        services.exercises.list(owner.userId),
      ]);
      const today = todayIn(owner.timeZone, services.now());
      return {
        today,
        workout: viewOf(workout, { today, locale: owner.locale, records: recordBook(journal) }),
        exerciseNames: exercises.map((exercise) => exercise.name),
      };
    }),
    route("GET", "/progress", None, (_query, owner) => progressScreen(services, owner)),
    route("GET", "/exercise", ById, ({ id }, owner) => exerciseScreen(services, owner, id)),
    route("GET", "/programs", None, async (_query, owner) => ({
      today: todayIn(owner.timeZone, services.now()),
      programs: await services.programs.list(owner.userId),
    })),
    route("GET", "/week-proposal", ProposalQuery, (query, owner) =>
      proposeWeek(services, owner, query),
    ),
    route("POST", "/describe", DescribeBodySchema, ({ text }, owner) =>
      describeWorkout(services, owner, text),
    ),
  ];
}
