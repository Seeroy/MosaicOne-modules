import { type OwnerContext, utcToLocal, zonedToUtc } from "@mosaic/sdk";
import type { BusyEvent } from "../../domain/day-facts.ts";
import { type Range, shiftDay } from "../../shared/days.ts";
import type { Services } from "../services.ts";

/** the busy timed events of the owner's calendars, null when the calendar cannot be read */
export async function busyEvents(
  services: Services,
  who: OwnerContext,
  { from, to }: Range,
): Promise<BusyEvent[] | null> {
  try {
    const events = await services.ctx.calendar.events({
      userId: who.userId,
      from: zonedToUtc(`${from}T00:00`, who.timeZone).toISOString(),
      to: zonedToUtc(`${shiftDay(to, 1)}T00:00`, who.timeZone).toISOString(),
    });
    return events
      .filter((event) => event.busy && !event.allDay)
      .map((event) => {
        const starts = new Date(event.startsAt);
        const ends = new Date(event.endsAt);
        return {
          title: event.title,
          start: utcToLocal(starts, who.timeZone),
          end: utcToLocal(ends, who.timeZone),
          minutes: Math.round((ends.getTime() - starts.getTime()) / 60_000),
        };
      });
  } catch (error: unknown) {
    services.ctx.logger.info("the calendar was not read", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
