import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import { Day, DeviceSchema, ReportSchema } from "../../shared/input.ts";
import { PERIODS } from "../../shared/kinds.ts";
import { removeUsage, saveReports } from "../actions/usage.ts";
import { rememberOwner } from "../owner.ts";
import { overview, trends } from "../overview.ts";
import type { Services } from "../services.ts";
import { route } from "./answer.ts";

const None = z.object({});
const OverviewQuery = z.object({ period: z.enum(PERIODS).default("week"), date: Day.optional() });
const OfDay = z.object({ date: Day, device: DeviceSchema });
const done = { done: true } as const;

/** the screens read the figures and the form of the owner writes them, without a model */
export function figureRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/overview", OverviewQuery, async (query, owner) => {
      await rememberOwner(services, owner);
      return overview(services, owner, query);
    }),
    route("GET", "/trends", None, (_query, owner) => trends(services, owner)),
    route("GET", "/day", OfDay, async ({ date, device }, owner) => ({
      record: await services.usage.record(owner.userId, date, device),
    })),
    // a new entry adds to what the day has, an opened day is saved as the form shows it
    route("POST", "/day", ReportSchema, async (report, owner) => {
      await rememberOwner(services, owner);
      await saveReports(services, owner, [report], "manual", "merge");
      return done;
    }),
    route("PUT", "/day", ReportSchema, async (report, owner) => {
      await rememberOwner(services, owner);
      await saveReports(services, owner, [report], "manual", "replace");
      return done;
    }),
    route("DELETE", "/day", OfDay, async (removal, owner) => {
      await removeUsage(services, owner.userId, removal);
      return done;
    }),
  ];
}
