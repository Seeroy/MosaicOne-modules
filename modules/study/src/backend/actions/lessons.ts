import { addDays, type OwnerContext } from "@mosaic/sdk";
import type { Lesson } from "../../domain/lessons.ts";
import { StudyError } from "../errors.ts";
import { type LessonKind, MANUAL_SOURCE } from "../../shared/states.ts";
import type { Services } from "../services.ts";
import { ensureSubject, type Ensured } from "./subjects.ts";

export interface AddLessons {
  subject: string;
  date: string;
  start?: string | undefined;
  end?: string | undefined;
  kind?: LessonKind | undefined;
  /** the same lesson in that many weeks, the first one included */
  weeks?: number | undefined;
}

/** lessons typed by hand, for an owner without a calendar of them */
export async function addLessons(
  services: Services,
  who: OwnerContext,
  input: AddLessons,
): Promise<Ensured & { ids: string[] }> {
  if (input.start !== undefined && input.end !== undefined && input.end <= input.start) {
    throw new StudyError("STUDY_INVALID", "the lesson ends before it starts");
  }
  const ensured = await ensureSubject(services, who.userId, input.subject);
  const lessons = Array.from({ length: input.weeks ?? 1 }, (_, week) => ({
    subjectId: ensured.subject.id,
    date: addDays(input.date, week * 7),
    start: input.start ?? null,
    end: input.end ?? null,
    kind: input.kind ?? null,
  }));
  const ids = await services.lessons.add(who.userId, MANUAL_SOURCE, lessons);
  await services.changed(who.userId);
  return { ...ensured, ids };
}

export async function mustManualLesson(
  services: Services,
  userId: string,
  id: string,
): Promise<Lesson> {
  const found = await services.lessons.get(userId, id);
  if (found?.source !== MANUAL_SOURCE) {
    throw new StudyError("STUDY_NOT_FOUND", "only a lesson added by hand can be removed here");
  }
  return found;
}

export async function removeLessons(
  services: Services,
  userId: string,
  ids: readonly string[],
): Promise<number> {
  const removed = await services.lessons.remove(userId, ids);
  if (removed > 0) await services.changed(userId);
  return removed;
}

/** returns the calendar chosen before */
export async function chooseCalendar(
  services: Services,
  userId: string,
  calendarId: string | null,
): Promise<string | null> {
  if (calendarId !== null) {
    const known = await services.ctx.calendar.calendars(userId);
    if (!known.some((calendar) => calendar.id === calendarId)) {
      throw new StudyError("STUDY_NOT_FOUND", "no such calendar, take the id from study.subjects");
    }
  }
  const before = await services.lessons.calendar(userId);
  await services.lessons.setCalendar(userId, calendarId);
  await services.changed(userId);
  return before;
}

export async function dropSource(
  services: Services,
  userId: string,
  source: string,
): Promise<boolean> {
  const dropped = await services.lessons.dropSource(userId, source);
  if (dropped) await services.changed(userId);
  return dropped;
}
