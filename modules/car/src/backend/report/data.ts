import type { OwnerContext } from "@mosaic/sdk";
import { computeStats } from "../../domain/stats.ts";
import { lineOf, summaryOf } from "../actions/overview.ts";
import { reminderStates } from "../actions/reminders.ts";
import { tireStates } from "../actions/tire-states.ts";
import type { Car } from "../model.ts";
import type { Services } from "../services.ts";

/** everything the report says about one car; no policies and no names, it is made to be handed over */
export async function reportData(services: Services, who: OwnerContext, car: Car) {
  const [journal, summary, tires, schedule] = await Promise.all([
    services.entries.journal(who.userId, car.id),
    summaryOf(services, who, car),
    tireStates(services, who, car),
    services.schedule.list(who.userId, car.id),
  ]);
  const stats = computeStats(journal.map(lineOf), {
    range: {},
    timeZone: who.timeZone,
    initialOdometer: car.initialOdometer,
  });
  const reminders = await reminderStates(services, who, car, summary.kmPerDay);
  return { car, journal, summary, stats, tires, schedule, reminders, who, madeAt: services.now() };
}

export type ReportData = Awaited<ReturnType<typeof reportData>>;
