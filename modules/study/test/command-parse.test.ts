import { describe, expect, test } from "bun:test";
import { parsePhrase } from "../src/backend/command-parse.ts";

const TODAY = "2026-12-03";

describe("/study_add", () => {
  test("is for the next class without a word about the deadline", () => {
    expect(parsePhrase("Физика: задачи 4–7", TODAY)).toEqual({
      subject: "Физика",
      text: "задачи 4–7",
      due: "next_lesson",
    });
    expect(parsePhrase("Физика: протокол к лабе", TODAY)).toMatchObject({
      text: "протокол",
      lessonKind: "lab",
    });
    expect(parsePhrase("Физика: конспект к следующей паре", TODAY)?.text).toBe("конспект");
  });

  test("reads a date, tomorrow and no deadline", () => {
    expect(parsePhrase("История: эссе до 12.12", TODAY)).toMatchObject({
      text: "эссе",
      due: "date",
      date: "2026-12-12",
    });
    expect(parsePhrase("History: essay by 12.01", TODAY)?.date).toBe("2027-01-12");
    expect(parsePhrase("История: эссе на завтра", TODAY)?.date).toBe("2026-12-04");
    expect(parsePhrase("История: прочитать книгу без срока", TODAY)?.due).toBe("none");
  });

  test("keeps what only looks like a date", () => {
    expect(parsePhrase("Физика: глава до 10.15", TODAY)).toEqual({
      subject: "Физика",
      text: "глава до 10.15",
      due: "next_lesson",
    });
    expect(parsePhrase("Физика: эссе до 32.12", TODAY)?.due).toBe("next_lesson");
    expect(parsePhrase("Физика: эссе до 30.02", TODAY)?.due).toBe("next_lesson");
  });

  test("wants both a subject and a task", () => {
    expect(parsePhrase("задачи 4–7", TODAY)).toBeNull();
    expect(parsePhrase("Физика:", TODAY)).toBeNull();
  });
});
