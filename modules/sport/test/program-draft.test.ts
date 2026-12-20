import { describe, expect, test } from "bun:test";
import {
  programFormOf,
  programInput,
  programProblem,
} from "../src/frontend/programs/program-draft.ts";
import type { ProgramView } from "../src/shared/contract.ts";

const TODAY = "2026-12-03";

const exercise = { name: "Жим 45 градусов", kind: "strength", note: "медленно", sets: [] } as const;

const program: ProgramView = {
  id: crypto.randomUUID(),
  name: "Acme",
  note: "",
  active: true,
  days: [
    {
      key: "a",
      name: "День А",
      weekday: null,
      time: null,
      minutes: 60,
      exercises: [{ ...exercise, sets: [{ reps: 10, seconds: 40 }] }],
    },
  ],
};

describe("the form of a programme", () => {
  const form = programFormOf(program, "ru", "День 1");

  test("keeps an exercise whose line was left alone", () => {
    expect(programProblem(form, TODAY, "ru")).toBeNull();
    const renamed = { ...form, name: "Acme 2" };
    expect(programInput(renamed, TODAY, "ru").days[0]?.exercises).toEqual(
      program.days[0]?.exercises ?? [],
    );
  });

  test("refuses a session shorter than the hub takes", () => {
    const days = form.days.map((day) => ({ ...day, minutes: "5" }));
    expect(programProblem({ ...form, days }, TODAY, "ru")).toBe("minutes");
  });
});
