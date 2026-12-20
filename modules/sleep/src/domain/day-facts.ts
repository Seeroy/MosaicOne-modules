import { minutesOf } from "../shared/clock.ts";
import { shiftDay } from "../shared/days.ts";

/** a busy timed event on the wall clock of the owner */
export interface BusyEvent {
  title: string;
  /** `YYYY-MM-DDTHH:mm` */
  start: string;
  end: string;
  /** how long it lasts */
  minutes: number;
}

export const MORNING_FROM = "04:00";
const EARLY_BEFORE = "09:00";
const EVENING_FROM = "19:00";
const LATE_END = "21:00";
const BUSY_DAY = 360;

const on = (event: BusyEvent, day: string): boolean => event.start.startsWith(`${day}T`);

/** the first thing of a morning: starts after the small hours and before noon */
export const firstOfMorning = (events: readonly BusyEvent[], day: string): BusyEvent | null =>
  events
    .filter((event) => event.start >= `${day}T${MORNING_FROM}` && event.start < `${day}T12:00`)
    .toSorted((left, right) => left.start.localeCompare(right.start))[0] ?? null;

/** the thing of an evening that holds the owner longest, past midnight included */
export const lastOfEvening = (events: readonly BusyEvent[], day: string): BusyEvent | null =>
  events
    .filter(
      (event) =>
        event.end > `${day}T${EVENING_FROM}` && event.start < `${shiftDay(day, 1)}T${MORNING_FROM}`,
    )
    .toSorted((left, right) => right.end.localeCompare(left.end))[0] ?? null;

export const endedLate = (events: readonly BusyEvent[], day: string): boolean => {
  const last = lastOfEvening(events, day);
  return last !== null && last.end >= `${day}T${LATE_END}`;
};

export const wasBusy = (events: readonly BusyEvent[], day: string): boolean =>
  events.filter((event) => on(event, day)).reduce((total, event) => total + event.minutes, 0) >=
  BUSY_DAY;

export const startedEarly = (events: readonly BusyEvent[], day: string): boolean => {
  const first = firstOfMorning(events, day);
  return first !== null && minutesOf(first.start.slice(11)) < minutesOf(EARLY_BEFORE);
};
