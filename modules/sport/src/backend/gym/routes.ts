import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import { Day, Id } from "../../shared/input.ts";
import { DescribeBodySchema } from "../../shared/contract.ts";
import { readWords } from "./actions/read-words.ts";
import { dayWorkouts, gymScreen, visitScreen } from "./overview.ts";
import type { Services } from "../services.ts";
import { route } from "../routes/answer.ts";

const OverviewQuery = z.object({ shown: z.coerce.number().int().min(1).max(1000).optional() });

/** The screen of the gym only reads here, and has words turned into a workout; it writes through the tools */
export function gymRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/gym/overview", OverviewQuery, (query, owner) =>
      gymScreen(services, owner, query),
    ),
    route("GET", "/gym/visit", z.object({ id: Id }), ({ id }, owner) =>
      visitScreen(services, owner, id),
    ),
    route("GET", "/gym/day-workouts", z.object({ date: Day }), ({ date }, owner) =>
      dayWorkouts(services, owner, date),
    ),
    route("POST", "/gym/read", DescribeBodySchema, async ({ text }, owner) =>
      readWords(services, owner, text),
    ),
  ];
}
