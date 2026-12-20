import { defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { byEnd, isCurrent } from "../../../domain/gym/state.ts";
import { shiftDay, weekStart } from "../../../shared/days.ts";
import { Day } from "../../../shared/input.ts";
import { heldBy, todayOf } from "../actions/held.ts";
import { membershipLine, visitLine, visitView, workoutsOf } from "../present.ts";
import type { Services } from "../../services.ts";
import { LABELS } from "../../tools/labels.ts";

const MAX_VISITS = 60;
const MONTH = 30;

export function gymReadTools(services: Services): ToolDefinition[] {
  const status = defineTool({
    name: "sport.gym_status",
    label: LABELS.gymStatus,
    description:
      "The memberships with ids: what is left of each, when it ends, whether it is frozen; and how many visits this week and month. For `how many visits are left`, `when does my pass end`, `how often do I go`",
    kind: "read",
    lookup: true,
    input: z.object({
      past: z.boolean().optional().describe("also the memberships that ended or ran out"),
    }),
    run: async ({ input, ctx }) => {
      const today = todayOf(services, ctx);
      const [all, week, month] = await Promise.all([
        heldBy(services, ctx),
        services.visits.list(ctx.userId, { from: weekStart(today), to: today }),
        services.visits.list(ctx.userId, { from: `${today.slice(0, 7)}-01`, to: today }),
      ]);
      const shown = input.past ? all : all.filter(isCurrent);
      return {
        today,
        visitedToday: week.some((visit) => visit.date === today),
        visitsThisWeek: week.length,
        visitsThisMonth: month.length,
        memberships: shown.toSorted(byEnd).map((held) => membershipLine(held, ctx.locale)),
      };
    },
  });

  const visits = defineTool({
    name: "sport.visits",
    label: LABELS.visits,
    description:
      "Gym visits with ids, newest first: the day, the membership charged and the workout linked. The last 30 days by default",
    kind: "read",
    lookup: true,
    input: z.object({ from: Day.optional(), to: Day.optional().describe("inclusive") }),
    run: async ({ input, ctx }) => {
      const today = todayOf(services, ctx);
      const from = input.from ?? shiftDay(input.to ?? today, -MONTH);
      const to = input.to ?? today;
      const found = await services.visits.list(ctx.userId, { from, to });
      const shown = found.slice(0, MAX_VISITS);
      const [memberships, workouts] = await Promise.all([
        heldBy(services, ctx),
        workoutsOf(services, ctx.userId, shown),
      ]);
      const around = { memberships, workouts, locale: ctx.locale };
      return {
        today,
        total: found.length,
        visits: shown.map((visit) => visitLine(visitView(visit, around))),
      };
    },
  });

  return [status, visits];
}
