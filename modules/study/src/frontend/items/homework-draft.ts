import type { HomeworkView } from "../../shared/contract.ts";
import type { DueMode, LessonKind } from "../../shared/states.ts";

export interface HomeworkDraft {
  subject: string;
  text: string;
  mode: DueMode;
  date: string;
  after: string;
  lessonKind: LessonKind | "any";
}

export const homeworkDraft = (
  homework: HomeworkView | undefined,
  today: string,
  subject: string,
): HomeworkDraft => ({
  subject: homework?.subject ?? subject,
  text: homework?.text ?? "",
  mode: homework?.mode ?? "next_lesson",
  date: homework?.dueOn ?? "",
  after: homework?.after ?? today,
  lessonKind: homework?.lessonKind ?? "any",
});

export const isReady = (draft: HomeworkDraft): boolean =>
  draft.subject.trim() !== "" &&
  draft.text.trim() !== "" &&
  (draft.mode !== "date" || draft.date !== "") &&
  (draft.mode !== "next_lesson" || draft.after !== "");

export const isChanged = (base: HomeworkDraft, draft: HomeworkDraft): boolean =>
  JSON.stringify(base) !== JSON.stringify(draft);

function dueInput(draft: HomeworkDraft) {
  switch (draft.mode) {
    case "date":
      return { due: draft.mode, date: draft.date };
    case "next_lesson":
      return {
        due: draft.mode,
        after: draft.after,
        lessonKind: draft.lessonKind === "any" ? null : draft.lessonKind,
      };
    case "none":
      return { due: draft.mode };
    default:
      return draft.mode satisfies never;
  }
}

export const homeworkInput = (draft: HomeworkDraft): Record<string, unknown> => ({
  subject: draft.subject.trim(),
  text: draft.text.trim(),
  ...dueInput(draft),
});
