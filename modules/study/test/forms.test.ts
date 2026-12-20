import { describe, expect, test } from "bun:test";
import { taskNote } from "../src/frontend/agenda/task-note.ts";
import { subjectDraft, subjectInput } from "../src/frontend/subjects/subject-draft.ts";
import type { HomeworkView } from "../src/shared/contract.ts";

describe("the form of a subject", () => {
  test("sends only what was filled in", () => {
    const base = subjectDraft(undefined);
    expect(subjectInput(base, { ...base, name: "Физика" })).toEqual({ name: "Физика" });
    expect(subjectInput(base, { ...base, name: "Физика", aliases: "физ, " })).toEqual({
      name: "Физика",
      aliases: ["физ"],
    });
  });
});

const note = (task: HomeworkView) => taskNote(task, "2026-11-10", "ru", (key) => key)[1];

describe("the line under a homework", () => {
  const homework: HomeworkView = {
    type: "homework",
    id: crypto.randomUUID(),
    subjectId: crypto.randomUUID(),
    subject: "Физика",
    text: "задачи",
    mode: "next_lesson",
    dueOn: null,
    after: "2026-11-01",
    lessonKind: null,
    due: { date: "2026-11-03", time: null, lessonKind: null },
    done: true,
    debt: false,
    files: [],
  };
  test("calls only open work overdue or waiting", () => {
    expect(note(homework)).toBe("due.until");
    expect(note({ ...homework, due: null })).toBe("due.none");
    expect(note({ ...homework, done: false })).toBe("due.late");
    expect(note({ ...homework, done: false, due: null })).toBe("due.waitingFor.any");
  });
});
