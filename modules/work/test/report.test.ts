import { describe, expect, test } from "bun:test";
import { toCsv } from "../src/backend/csv.ts";
import type { Entry } from "../src/backend/entries-store.ts";
import { buildReport } from "../src/backend/report.ts";
import { boundsOf, daysOf } from "../src/backend/time.ts";

const zone = "Europe/Moscow";
const now = new Date("2026-12-04T12:00:30Z");

const entry = (from: string, to: string | null, extra: Partial<Entry> = {}): Entry => ({
  id: from,
  projectId: null,
  project: null,
  note: "",
  tags: [],
  startedAt: new Date(from),
  endedAt: to === null ? null : new Date(to),
  source: "manual",
  sourceRef: null,
  ...extra,
});

// Moscow is three hours ahead: the second entry goes over midnight, the last one still runs
const entries = [
  entry("2026-12-01T07:00:00Z", "2026-12-01T10:30:00Z", { project: "Acme" }),
  entry("2026-12-02T20:00:00Z", "2026-12-02T22:15:00Z", { project: "Site", note: "=1+1; draft" }),
  entry("2026-12-04T11:00:00Z", null, { project: "Acme", tags: ["review", "urgent"] }),
];

describe("periods", () => {
  test("a week starts on Monday, a month ends on its own last day", () => {
    expect(daysOf("week", "2026-12-06")).toEqual({ first: "2026-11-30", last: "2026-12-06" });
    expect(daysOf("month", "2028-02-10")).toEqual({ first: "2028-02-01", last: "2028-02-29" });
  });

  test("a day of a clock change is as long as it really is", () => {
    const [from, to] = boundsOf({ first: "2026-03-29", last: "2026-03-29" }, "Europe/Berlin");
    expect((to.getTime() - from.getTime()) / 3_600_000).toBe(23);
  });
});

describe("the report", () => {
  const week = daysOf("week", "2026-12-04");
  const report = buildReport(entries, week, zone, now);

  test("splits an entry at midnight and counts a running one up to now", () => {
    expect(report.days.map((day) => day.minutes)).toEqual([0, 210, 60, 75, 60, 0, 0]);
    expect(report.totalMinutes).toBe(405);
  });

  test("puts the busiest project first", () => {
    expect(report.projects).toEqual([
      { name: "Acme", minutes: 270 },
      { name: "Site", minutes: 135 },
    ]);
  });

  test("clips what began before the period", () => {
    const day = buildReport(entries, daysOf("day", "2026-12-03"), zone, now);
    expect(day.totalMinutes).toBe(75);
  });

  test("the minutes of the CSV add up to the report of the month", () => {
    const month = daysOf("month", "2026-12-04");
    const csv = toCsv(entries, month, { timeZone: zone, locale: "en", now });
    const rows = csv.split("\r\n").slice(1);
    const sum = rows.reduce((total, row) => total + Number(row.split(",")[3]), 0);
    expect(sum).toBe(buildReport(entries, month, zone, now).totalMinutes);
    expect(rows[1]).toBe("2026-12-02,23:00,24:00,60,Site,,'=1+1; draft");
    expect(rows[3]).toBe('2026-12-04,14:00,15:00,60,Acme,"review, urgent",');
  });

  test("the Russian CSV splits by a semicolon and quotes it inside a cell", () => {
    const csv = toCsv(entries, daysOf("day", "2026-12-02"), { timeZone: zone, locale: "ru", now });
    expect(csv.split("\r\n")[1]).toBe('2026-12-02;23:00;24:00;60;Site;;"\'=1+1; draft"');
  });
});
