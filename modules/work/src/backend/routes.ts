import { type HttpRoute, invalidRequest, NOT_FOUND, todayIn, utcToLocal } from "@mosaic/sdk";
import { z } from "zod";
import { toCsv } from "./csv.ts";
import type { EntriesStore } from "./entries-store.ts";
import { presentEntry } from "./present.ts";
import type { ProjectsStore } from "./projects-store.ts";
import { Day, Id, PeriodName } from "./schemas.ts";
import type { Summary } from "./summary.ts";

const Asked = z.object({ period: PeriodName.default("week"), date: Day.optional() });

export interface RouteParts {
  summary: Summary;
  entries: EntriesStore;
  projects: ProjectsStore;
}

/** The screen only reads here; it writes through the tools, under the write policy */
export function workRoutes({ summary, entries, projects }: RouteParts): HttpRoute[] {
  return [
    {
      method: "GET",
      path: "/overview",
      handler: async (request) => {
        const asked = Asked.safeParse(request.query);
        if (!asked.success) return invalidRequest(asked.error);
        const now = new Date();
        const date = asked.data.date ?? todayIn(request.timeZone, now);
        const [current, shown, known] = await Promise.all([
          summary.current(request, now),
          summary.period(request, asked.data.period, date, now),
          projects.list(request.userId),
        ]);
        const present = (entry: (typeof shown.entries)[number]) =>
          presentEntry(entry, request.timeZone, now);
        return {
          status: 200,
          body: {
            now: utcToLocal(now, request.timeZone),
            current: { ...current, running: current.running && present(current.running) },
            report: shown.report,
            entries: shown.entries.toReversed().map(present),
            projects: known,
          },
        };
      },
    },
    {
      method: "GET",
      path: "/entry",
      handler: async ({ userId, query, timeZone }) => {
        const id = Id.safeParse(query["id"]);
        if (!id.success) return invalidRequest(id.error);
        const entry = await entries.get(userId, id.data);
        return entry ? { status: 200, body: presentEntry(entry, timeZone) } : NOT_FOUND;
      },
    },
    {
      method: "GET",
      path: "/export",
      handler: async (request) => {
        const asked = Asked.safeParse(request.query);
        if (!asked.success) return invalidRequest(asked.error);
        const now = new Date();
        const { report, entries: found } = await summary.period(
          request,
          asked.data.period,
          asked.data.date,
          now,
        );
        return {
          status: 200,
          body: {
            filename: `work-${report.first}-${report.last}.csv`,
            csv: toCsv(found, report, { ...request, now }),
          },
        };
      },
    },
  ];
}
