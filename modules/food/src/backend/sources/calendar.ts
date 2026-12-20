import { type OwnerContext, utcToLocal, zonedToUtc } from "@mosaic/sdk";
import type { Busy } from "../../domain/advice.ts";
import { minutesOf } from "../../shared/clock.ts";
import { shiftDay } from "../../shared/days.ts";
import type { Services } from "../services.ts";

/** when the owner is busy on a day, hours only: titles are not read; null without a calendar */
export async function busyOn(
  services: Services,
  who: OwnerContext,
  date: string,
): Promise<Busy[] | null> {
  try {
    const events = await services.ctx.calendar.events({
      userId: who.userId,
      from: zonedToUtc(`${date}T00:00`, who.timeZone).toISOString(),
      to: zonedToUtc(`${shiftDay(date, 1)}T00:00`, who.timeZone).toISOString(),
    });
    const minutesOn = (instant: string): number => {
      const local = utcToLocal(new Date(instant), who.timeZone);
      if (local.slice(0, 10) < date) return 0;
      return local.slice(0, 10) > date ? 1440 : minutesOf(local.slice(11));
    };
    return events
      .filter((event) => event.busy && !event.allDay)
      .map((event) => ({ start: minutesOn(event.startsAt), end: minutesOn(event.endsAt) }))
      .filter((block) => block.end > block.start);
  } catch (error: unknown) {
    services.ctx.logger.info("the calendar was not read", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
