import {
  addDays,
  type CalendarEventInfo,
  type OwnerContext,
  utcToLocal,
  zonedToUtc,
} from "@mosaic/sdk";
import type { Subject } from "../domain/board.ts";
import type { Lesson } from "../domain/lessons.ts";
import { kindOfTitle, matchTitle } from "../domain/match.ts";
import { CALENDAR_SOURCE } from "../shared/states.ts";
import type { Hub } from "./hub.ts";

/** both days inclusive */
export interface Period {
  from: string;
  to: string;
}

const dayAndTime = (
  event: CalendarEventInfo,
  timeZone: string,
): { date: string; start: string | null; end: string | null } => {
  if (event.allDay) return { date: event.start.slice(0, 10), start: null, end: null };
  const start = utcToLocal(new Date(event.startsAt), timeZone);
  const end = utcToLocal(new Date(event.endsAt), timeZone);
  return { date: start.slice(0, 10), start: start.slice(11), end: end.slice(11) };
};

export interface CalendarReading {
  lessons: Lesson[];
  /** titles of events no subject claims, each once */
  unmatched: string[];
}

/**
 * The events of the chosen calendar as lessons. Nothing is copied: the calendar is read every time, so
 * a lesson that moved or disappeared is seen at once
 */
export async function readCalendar(
  hub: Hub,
  who: OwnerContext,
  calendarId: string,
  subjects: readonly Subject[],
  period: Period,
): Promise<CalendarReading> {
  const events = await hub.calendar.events({
    userId: who.userId,
    from: zonedToUtc(`${period.from}T00:00`, who.timeZone).toISOString(),
    to: zonedToUtc(`${addDays(period.to, 1)}T00:00`, who.timeZone).toISOString(),
  });
  const lessons: Lesson[] = [];
  const unmatched = new Set<string>();
  for (const event of events) {
    if (event.calendarId !== calendarId) continue;
    const subject = matchTitle(event.title, subjects);
    if (!subject) {
      unmatched.add(event.title);
      continue;
    }
    lessons.push({
      id: null,
      subjectId: subject.id,
      ...dayAndTime(event, who.timeZone),
      kind: kindOfTitle(event.title),
      source: CALENDAR_SOURCE,
    });
  }
  return { lessons, unmatched: [...unmatched].toSorted() };
}
