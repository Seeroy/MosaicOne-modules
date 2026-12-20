import { describe, expect, test } from "bun:test";
import { resolveDue } from "../src/domain/due.ts";
import type { Lesson } from "../src/domain/lessons.ts";
import { kindOfTitle, matchTitle } from "../src/domain/match.ts";

const lesson = (date: string, kind: Lesson["kind"] = null, subjectId = "physics"): Lesson => ({
  id: null,
  subjectId,
  date,
  start: "10:00",
  end: null,
  kind,
  source: "manual",
});

const rule = {
  subjectId: "physics",
  mode: "next_lesson",
  dueOn: null,
  after: "2026-11-10",
  lessonKind: null,
} as const;

describe("the date of a homework", () => {
  test("is the first lesson of the subject after the day it was given", () => {
    const lessons = [
      lesson("2026-11-10"),
      lesson("2026-11-12", null, "history"),
      lesson("2026-11-13", "lecture"),
      lesson("2026-11-17", "lab"),
    ];
    expect(resolveDue(rule, lessons)?.date).toBe("2026-11-13");
    expect(resolveDue({ ...rule, lessonKind: "lab" }, lessons)?.date).toBe("2026-11-17");
  });

  test("waits while no such lesson is known", () => {
    expect(resolveDue(rule, [lesson("2026-11-10")])).toBeNull();
  });

  test("is the date that was named", () => {
    const dated = { ...rule, mode: "date", dueOn: "2026-12-01", after: null } as const;
    expect(resolveDue(dated, [])?.date).toBe("2026-12-01");
    expect(resolveDue({ ...rule, mode: "none", after: null }, [lesson("2026-11-13")])).toBeNull();
  });
});

describe("a title of a calendar event", () => {
  const subjects = [
    { id: "1", name: "Физика", aliases: [] },
    { id: "2", name: "Физическая культура", aliases: ["физра"] },
    { id: "3", name: "Базы данных", aliases: ["БД"] },
  ];

  test("names its subject by the name or another name, as whole words", () => {
    expect(matchTitle("Лаб. Физика, ауд. 101", subjects)?.id).toBe("1");
    expect(matchTitle("физра", subjects)?.id).toBe("2");
    expect(matchTitle("БД (лекция)", subjects)?.id).toBe("3");
    expect(matchTitle("Обед", subjects)).toBeNull();
  });

  test("tells the kind of the class", () => {
    expect(kindOfTitle("Лекция: Физика")).toBe("lecture");
    expect(kindOfTitle("лаб. раб. Физика")).toBe("lab");
    expect(kindOfTitle("Физика (практика)")).toBe("practice");
    expect(kindOfTitle("Физика")).toBeNull();
  });
});
