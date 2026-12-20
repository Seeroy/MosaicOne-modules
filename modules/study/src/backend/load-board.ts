import { addDays, type OwnerContext, todayIn } from "@mosaic/sdk";
import type { Board, Homework, ResolvedHomework } from "../domain/board.ts";
import { type Due, resolveDue } from "../domain/due.ts";
import { type Lesson, mergeLessons } from "../domain/lessons.ts";
import { CALENDAR_AHEAD_DAYS, CALENDAR_BEHIND_DAYS, CALENDAR_MAX_DAYS } from "../shared/limits.ts";
import { type CalendarReading, type Period, readCalendar } from "./calendar-lessons.ts";
import type { Services } from "./services.ts";

/** far enough back for the oldest task still waiting for its lesson, and well ahead */
function periodOf(today: string, homework: readonly Homework[]): Period {
  const to = addDays(today, CALENDAR_AHEAD_DAYS);
  const earliest = addDays(to, -CALENDAR_MAX_DAYS);
  const waiting = homework.flatMap((item) => (!item.done && item.after ? [item.after] : []));
  const wanted = [addDays(today, -CALENDAR_BEHIND_DAYS), ...waiting].toSorted()[0] ?? today;
  return { from: wanted < earliest ? earliest : wanted, to };
}

/** what was done keeps the date it had then */
const doneDue = (item: Homework): Due | null =>
  item.doneDue === null ? null : { date: item.doneDue, time: null, lessonKind: item.lessonKind };

const resolve = (item: Homework, lessons: readonly Lesson[]): ResolvedHomework => ({
  ...item,
  due: item.done ? doneDue(item) : resolveDue(item, lessons),
});

export interface Loaded {
  board: Board;
  calendarId: string | null;
  unmatched: string[];
}

export async function loadAll(services: Services, who: OwnerContext): Promise<Loaded> {
  const { userId } = who;
  const [subjects, labs, homework, stored, files, calendarId] = await Promise.all([
    services.subjects.list(userId),
    services.labs.list(userId),
    services.homework.list(userId),
    services.lessons.list(userId),
    services.files.list(userId),
    services.lessons.calendar(userId),
  ]);
  const today = todayIn(who.timeZone, services.now());
  const reading: CalendarReading =
    calendarId === null
      ? { lessons: [], unmatched: [] }
      : await readCalendar(services.ctx, who, calendarId, subjects, periodOf(today, homework));
  const lessons = mergeLessons([...stored, ...reading.lessons]);
  return {
    board: {
      today,
      subjects,
      labs,
      homework: homework.map((item) => resolve(item, lessons)),
      lessons,
      files,
    },
    calendarId,
    unmatched: reading.unmatched,
  };
}

export const loadBoard = async (services: Services, who: OwnerContext): Promise<Board> =>
  (await loadAll(services, who)).board;
