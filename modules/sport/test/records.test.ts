import { describe, expect, test } from "bun:test";
import { durationOf, levelOf, loadOf } from "../src/domain/load.ts";
import type { Workout } from "../src/domain/model.ts";
import { seriesOf } from "../src/domain/progress.ts";
import { beatenIn, recordsOf, sessionsOf } from "../src/domain/records.ts";
import { usualBefore, weeksOf } from "../src/domain/weekly.ts";
import type { SetData } from "../src/shared/input.ts";

const SQUAT = "squat";

const workout = (
  id: string,
  date: string,
  sets: SetData[],
  patch: Partial<Workout> = {},
): Workout => ({
  id,
  date,
  time: null,
  title: "",
  kind: "strength",
  status: "done",
  minutes: null,
  effort: null,
  avgHr: null,
  maxHr: null,
  note: "",
  programId: null,
  programDay: null,
  source: "owner",
  sourceKey: null,
  entries: [{ exerciseId: SQUAT, name: "Squat", kind: "strength", sets, note: "" }],
  ...patch,
});

const journal = [
  workout("a", "2026-11-02", [
    { reps: 5, weight: 80 },
    { reps: 5, weight: 80 },
  ]),
  workout("b", "2026-11-09", [{ reps: 3, weight: 90 }]),
  workout("c", "2026-11-16", [{ reps: 8, weight: 85 }]),
  workout("d", "2026-11-23", [{ reps: 1, weight: 200 }], { status: "planned" }),
];

describe("records of an exercise", () => {
  const sessions = sessionsOf(journal, SQUAT);

  test("count only what was done", () => {
    expect(
      recordsOf(sessions).map(({ type, value, workoutId }) => [type, value, workoutId]),
    ).toEqual([
      ["weight", 90, "b"],
      ["e1rm", 107.7, "c"],
      ["volume", 800, "a"],
    ]);
  });

  test("the first time is not a record, a better one later is", () => {
    expect(beatenIn(sessions, "a")).toEqual([]);
    expect(beatenIn(sessions, "b")).toEqual(["weight", "e1rm"]);
    expect(beatenIn(sessions, "c")).toEqual(["e1rm"]);
  });

  test("two workouts of one day stand in the order of their time", () => {
    const sets = [{ reps: 5, weight: 80 }];
    const evening = workout("a", "2026-11-02", sets, { time: "19:00" });
    const morning = workout("b", "2026-11-02", sets, { time: "08:00" });
    expect(sessionsOf([evening, morning], SQUAT).map((item) => item.workoutId)).toEqual(["b", "a"]);
  });

  test("a pace is better when lower, and a sprint has none", () => {
    const runs = sessionsOf(
      [
        workout("r1", "2026-11-01", [{ distance: 3000, seconds: 1080 }]),
        workout("r2", "2026-11-08", [
          { distance: 5000, seconds: 1650 },
          { distance: 100, seconds: 12 },
        ]),
      ],
      SQUAT,
    );
    expect(recordsOf(runs).map(({ type, value }) => [type, value])).toEqual([
      ["distance", 5000],
      ["pace", 330],
      ["duration", 1650],
    ]);
    expect(seriesOf(runs, "speed").map((point) => point.value)).toEqual([10, 11.05]);
  });

  test("the chart of the squat has a point a session", () => {
    expect(seriesOf(sessions, "weight").map((point) => point.value)).toEqual([80, 90, 85]);
  });
});

describe("load and weeks", () => {
  test("minutes are counted from sets when not told, and said to be", () => {
    const sets = workout("a", "2026-11-02", [{ reps: 5 }, { seconds: 600 }]);
    expect(durationOf(sets)).toEqual({ minutes: 13, estimated: true });
    expect(loadOf({ ...sets, minutes: 60, effort: 8 })).toBe(480);
    expect([levelOf(0), levelOf(90), levelOf(300), levelOf(480)]).toEqual([
      "rest",
      "light",
      "moderate",
      "hard",
    ]);
  });

  test("empty weeks stay in the row, and one week is too little to compare with", () => {
    expect(weeksOf(journal, "2026-11-25", 4).map((week) => week.workouts)).toEqual([1, 1, 1, 0]);
    expect(usualBefore(journal, "2026-11-09")).toBeNull();
    expect(usualBefore(journal, "2026-11-23")).toMatchObject({ weeks: 3, workouts: 1 });
  });
});
