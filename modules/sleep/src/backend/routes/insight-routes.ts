import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import { PERIODS } from "../../shared/kinds.ts";
import { overview, patterns, trends } from "../actions/insights.ts";
import { adviceTonight } from "../actions/tonight.ts";
import type { Services } from "../services.ts";
import { reasonText } from "../words.ts";
import { route } from "./answer.ts";

const None = z.object({});
const TrendsQuery = z.object({ period: z.enum(PERIODS).default("month") });

export function insightRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/overview", None, (_query, owner) => overview(services, owner)),
    // the advice asks other modules, so a slow or broken one does not hold the nights back
    route("GET", "/tonight", None, async (_query, owner) => {
      const advice = await adviceTonight(services, owner);
      return {
        ...advice,
        reasons: advice.reasons.map((reason) => reasonText(reason, owner.locale)),
      };
    }),
    route("GET", "/trends", TrendsQuery, ({ period }, owner) => trends(services, owner, period)),
    route("GET", "/patterns", None, (_query, owner) => patterns(services, owner)),
  ];
}
