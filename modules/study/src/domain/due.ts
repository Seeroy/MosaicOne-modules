import type { DueMode, LessonKind } from "../shared/states.ts";
import type { Lesson } from "./lessons.ts";

export interface DueRule {
  subjectId: string;
  mode: DueMode;
  dueOn: string | null;
  after: string | null;
  lessonKind: LessonKind | null;
}

/** when something is due, as far as the schedule knows now */
export interface Due {
  date: string;
  /** the start of the lesson it hangs on */
  time: string | null;
  lessonKind: LessonKind | null;
}

/**
 * A date is a date; "next lesson" is the first lesson of the subject after the day it was given, looked
 * up every time, so it moves with the schedule and stays empty while no such lesson is known
 */
export function resolveDue(rule: DueRule, lessons: readonly Lesson[]): Due | null {
  switch (rule.mode) {
    case "none":
      return null;
    case "date":
      return rule.dueOn === null ? null : { date: rule.dueOn, time: null, lessonKind: null };
    case "next_lesson": {
      const after = rule.after;
      if (after === null) return null;
      // `lessons` are in order of time
      const found = lessons.find(
        (lesson) =>
          lesson.subjectId === rule.subjectId &&
          lesson.date > after &&
          (rule.lessonKind === null || lesson.kind === rule.lessonKind),
      );
      return found ? { date: found.date, time: found.start, lessonKind: found.kind } : null;
    }
    default:
      return rule.mode satisfies never;
  }
}
