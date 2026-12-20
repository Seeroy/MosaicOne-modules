import { describe, expect, test } from "bun:test";
import { type Gap, outlookOf, planWeek, startIn, type Wanted } from "../src/domain/planner.ts";

const session = (title: string, patch: Partial<Wanted> = {}): Wanted => ({
  title,
  kind: "strength",
  minutes: 60,
  weekday: null,
  time: null,
  program: null,
  ...patch,
});

// 2026-12-07 is a Monday
const gap = (day: number, start: string, end: string): Gap => ({
  date: `2026-12-${String(day).padStart(2, "0")}`,
  start,
  end,
});
const WEEK = [7, 8, 9, 10, 11, 12, 13];
const open = WEEK.map((day) => gap(day, "07:00", "22:00"));

const plan = (wanted: Wanted[], gaps: Gap[] | null, taken: string[] = []) =>
  planWeek({ from: "2026-12-07", days: 7, wanted, taken, gaps, preferredTime: null });

describe("a start inside the free time", () => {
  test("keeps the wished time, or comes as close as the gaps let it", () => {
    expect(startIn([gap(8, "07:00", "22:00")], "2026-12-08", 60, "07:00")).toBe("07:00");
    const busyMorning = [gap(8, "09:10", "10:00"), gap(8, "12:05", "22:00")];
    expect(startIn(busyMorning, "2026-12-08", 60, "07:00")).toBe("12:15");
    expect(startIn(busyMorning, "2026-12-08", 45, "07:00")).toBe("09:15");
    expect(startIn(busyMorning, "2026-12-09", 45, "07:00")).toBeNull();
  });
});

describe("the plan of a week", () => {
  test("never offers a time that is taken", () => {
    const gaps = open.filter((item) => item.date !== "2026-12-08");
    const found = plan(
      [session("A", { weekday: 2, time: "07:00" })],
      [...gaps, gap(8, "12:00", "14:00")],
    );
    expect(found.placed).toMatchObject([{ date: "2026-12-08", time: "12:00" }]);
  });

  test("spreads sessions apart and keeps weekdays", () => {
    const found = plan([session("A"), session("B", { weekday: 1 }), session("C")], open);
    expect(found.placed.map((item) => [item.title, item.date])).toEqual(
      [
        ["B", "2026-12-07"],
        ["A", "2026-12-13"],
        ["C", "2026-12-10"],
      ].toSorted((a, b) => String(a[1]).localeCompare(String(b[1]))),
    );
  });

  test("leaves out what fits nowhere and says why", () => {
    expect(plan([session("A")], [gap(9, "10:00", "10:30")]).unplaced).toEqual([
      { title: "A", reason: "no_time" },
    ]);
    const full = WEEK.map((day) => `2026-12-${String(day).padStart(2, "0")}`);
    expect(plan([session("A")], open, full).unplaced).toEqual([{ title: "A", reason: "no_day" }]);
  });

  test("promises no time without a calendar", () => {
    expect(plan([session("A")], null).placed).toMatchObject([{ time: null }]);
  });

  test("warns of a jump in load only when there is something to compare with", () => {
    const heavy = [{ kind: "run" as const, minutes: 120 }];
    expect(outlookOf(heavy, 0, 400)).toEqual({ planned: 840, usual: 400, spike: true });
    expect(outlookOf(heavy, 0, null).spike).toBe(false);
  });
});
