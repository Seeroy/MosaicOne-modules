import type { LessonView } from "../../shared/contract.ts";
import { LessonRow } from "./LessonRow.tsx";

export function LessonList({
  lessons,
  named = true,
  noted = false,
}: {
  lessons: readonly LessonView[];
  /** false on the page of a subject, where its name would repeat on every row */
  named?: boolean;
  /** each class offers its note */
  noted?: boolean;
}) {
  return (
    <ul>
      {lessons.map((lesson) => (
        <LessonRow
          key={`${lesson.subjectId}:${lesson.date}:${lesson.start ?? ""}:${lesson.source}`}
          lesson={lesson}
          named={named}
          noted={noted}
        />
      ))}
    </ul>
  );
}
