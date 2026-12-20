import { LESSON_KINDS, type LessonKind } from "../../shared/states.ts";

export interface LessonDraft {
  subject: string;
  date: string;
  start: string;
  kind: LessonKind | "any";
  weeks: string;
}

export const lessonDraft = (today: string): LessonDraft => ({
  subject: "",
  date: today,
  start: "",
  kind: "any",
  weeks: "1",
});

export const isLessonKind = (value: string): value is LessonDraft["kind"] =>
  value === "any" || LESSON_KINDS.some((kind) => kind === value);

export const lessonInput = (draft: LessonDraft): Record<string, unknown> => ({
  subject: draft.subject.trim(),
  date: draft.date,
  ...(draft.start !== "" && { start: draft.start }),
  ...(draft.kind !== "any" && { kind: draft.kind }),
  weeks: Number(draft.weeks),
});
