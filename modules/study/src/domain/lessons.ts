import type { LessonKind } from "../shared/states.ts";

export interface Lesson {
  /** null for a lesson read from the calendar, which is changed there */
  id: string | null;
  subjectId: string;
  /** `YYYY-MM-DD` */
  date: string;
  /** `HH:mm`, null when only the day is known */
  start: string | null;
  end: string | null;
  kind: LessonKind | null;
  /** `manual`, `calendar` or the id of the package that pushed it */
  source: string;
}

export const byLessonTime = (a: Lesson, b: Lesson): number =>
  a.date.localeCompare(b.date) || (a.start ?? "").localeCompare(b.start ?? "");

/** one lesson of two sources (the calendar and the package that wrote it) counts once */
export function mergeLessons(lessons: readonly Lesson[]): Lesson[] {
  const merged = new Map<string, Lesson>();
  for (const lesson of lessons) {
    const key = [lesson.subjectId, lesson.date, lesson.start ?? ""].join("|");
    const known = merged.get(key);
    if (!known || (known.kind === null && lesson.kind !== null)) merged.set(key, lesson);
  }
  return [...merged.values()].toSorted(byLessonTime);
}
