import { describe, expect, test } from "bun:test";
import { categoryOf } from "../src/domain/classify.ts";
import { compare } from "../src/domain/compare.ts";
import type { Rule, Usage, UsageDay } from "../src/domain/model.ts";
import { parseUsage } from "../src/domain/parse-text.ts";
import { appTotals, sum, tally } from "../src/domain/tally.ts";
import { reportsIn } from "../src/domain/vision.ts";
import { emptyForm, isChanged } from "../src/frontend/editor/report-form.ts";
import { rangeOf, stepPeriod } from "../src/shared/days.ts";
import { formatMinutes, parseDuration } from "../src/shared/duration.ts";
import { looksLikeSite, nameKey } from "../src/shared/names.ts";

const rule = (key: string, categoryId: string, match: Rule["match"] = "contains"): Rule => ({
  id: key,
  pattern: key,
  key,
  match,
  categoryId,
});

const day = (date: string, totalMinutes: number | null = null): UsageDay => ({
  date,
  device: "android",
  totalMinutes,
  source: "manual",
});

const used = (date: string, key: string, minutes: number): Usage => ({
  date,
  device: "android",
  kind: "app",
  name: key,
  key,
  minutes,
});

describe("durations", () => {
  test.each([
    ["80", 80],
    ["1:20", 80],
    ["1 ч 20 мин", 80],
    ["1ч20м", 80],
    ["2 часа", 120],
    ["2 часа и 5 минут", 125],
    ["1,5 ч", 90],
    ["1h 20m", 80],
    ["45 min", 45],
    ["3 ч.", 180],
  ])("reads %s", (text, minutes) => {
    expect(parseDuration(text)).toBe(minutes);
  });

  test.each(["", "youtube", "2 мес", "1:75", "ч", "-5"])("refuses %p", (text) => {
    expect(parseDuration(text)).toBeNull();
  });

  test("writes them back", () => {
    expect(formatMinutes(80, "ru")).toBe("1 ч 20 мин");
    expect(formatMinutes(120, "en")).toBe("2h");
    expect(parseDuration(formatMinutes(312, "en"))).toBe(312);
  });
});

describe("names and periods", () => {
  test("one app under any spelling", () => {
    expect(nameKey("  YouTube ")).toBe("youtube");
    expect(nameKey("https://www.Acme.test/")).toBe("acme.test");
    expect(looksLikeSite("m.youtube.com")).toBe(true);
    expect(looksLikeSite("Visual Studio Code")).toBe(false);
  });

  test("weeks start on Monday and months step over lengths", () => {
    expect(rangeOf("week", "2026-12-03")).toEqual({ from: "2026-11-30", to: "2026-12-07" });
    expect(rangeOf("month", "2026-12-03")).toEqual({ from: "2026-12-01", to: "2027-01-01" });
    expect(stepPeriod("month", "2026-03-31", -1)).toBe("2026-02-01");
  });
});

const days = (minutes: number, ...dates: string[]) => dates.map((date) => day(date, minutes));

describe("categories and totals", () => {
  const rules = [
    rule("youtube", "video"),
    rule("youtube music", "music"),
    rule("x", "social", "exact"),
  ];

  test("an exact rule wins, then the longest piece", () => {
    expect(categoryOf("youtube music", rules)).toBe("music");
    expect(categoryOf("m.youtube.com", rules)).toBe("video");
    expect(categoryOf("x", rules)).toBe("social");
    expect(categoryOf("xcode", rules)).toBeNull();
  });

  test("what the total holds beyond the listed apps is the unlisted rest", () => {
    const tallies = tally(
      [day("2026-12-01", 300), day("2026-12-02", 10)],
      [
        used("2026-12-01", "youtube", 80),
        used("2026-12-01", "maps", 20),
        used("2026-12-02", "youtube", 30),
      ],
      rules,
    );
    const found = sum(tallies);
    // a total smaller than its apps is not believed
    expect(found).toMatchObject({ total: 330, days: 2 });
    expect(Object.fromEntries(found.slices)).toEqual({ video: 110, unsorted: 20, unlisted: 200 });
  });

  test("the same app of two days is one line", () => {
    const apps = appTotals(
      [used("2026-12-01", "youtube", 80), used("2026-12-02", "youtube", 30)],
      rules,
    );
    expect(apps).toEqual([
      { key: "youtube", name: "youtube", kind: "app", minutes: 110, categoryId: "video" },
    ]);
  });

  test("a week is compared only with enough days on both sides", () => {
    const before = days(100, "2026-11-23", "2026-11-24", "2026-11-25");
    const thin = tally([...before, ...days(200, "2026-11-30", "2026-12-01")], [], []);
    expect(compare(thin, "week", "2026-12-03")).toBeNull();
    const full = tally([...before, ...days(160, "2026-11-30", "2026-12-01", "2026-12-02")], [], []);
    expect(compare(full, "week", "2026-12-03")?.total).toBe(60);
  });
});

describe("a line typed by hand", () => {
  test("names a day, a device, apps and a total", () => {
    const parsed = parseUsage(
      "вчера mac: youtube 1ч 20м, Visual Studio Code - 2:10; всего 5ч",
      "2026-12-03",
    );
    expect(parsed).toEqual({
      date: "2026-12-02",
      device: "mac",
      totalMinutes: 300,
      items: [
        { name: "youtube", minutes: 80 },
        { name: "Visual Studio Code", minutes: 130 },
      ],
      unread: [],
    });
  });

  test("keeps a decimal comma and says what it did not read", () => {
    const parsed = parseUsage("telegram 1,5 ч, что-то ещё", "2026-12-03");
    expect(parsed.items).toEqual([{ name: "telegram", minutes: 90 }]);
    expect(parsed.unread).toEqual(["что-то ещё"]);
  });
});

const part = (name: string) => ({
  date: "2026-12-02",
  device: "mac",
  items: [{ name, minutes: 5 }],
});

test("a name typed without a time is already something to lose", () => {
  const base = emptyForm("2026-12-03");
  const [row] = base.rows;
  expect(isChanged(base, base)).toBe(false);
  expect(isChanged(base, { ...base, rows: [{ ...row, id: "1", name: "Acme", time: "" }] })).toBe(
    true,
  );
});

describe("the answer of the model", () => {
  const hints = { today: "2026-12-03", date: "2026-12-03", device: null };

  test("is read leniently, row by row", () => {
    const reports = reportsIn(
      'Here: ```json\n{"reports":[{"date":"2026-12-02","device":"android","totalMinutes":"5h 12m","items":[{"name":"YouTube","minutes":80},{"name":"acme.test","minutes":"12m"},{"name":"Clock","minutes":0},{"name":"","minutes":5},42]}]}```',
      hints,
    );
    expect(reports).toEqual([
      {
        date: "2026-12-02",
        device: "android",
        totalMinutes: 312,
        items: [
          { name: "YouTube", kind: "app", minutes: 80 },
          { name: "acme.test", kind: "site", minutes: 12 },
        ],
      },
    ]);
  });

  test("a day to come and an unknown device fall back to the hints", () => {
    const reports = reportsIn(
      '{"reports":[{"date":"2027-01-01","device":"tv","items":[{"name":"A","minutes":5}]}]}',
      hints,
    );
    expect(reports?.[0]).toMatchObject({ date: "2026-12-03", device: "other", totalMinutes: null });
  });

  test("two pictures of one day make one report", () => {
    const reports = reportsIn(
      JSON.stringify({ reports: [part("A"), part("B"), part("A")] }),
      hints,
    );
    expect(reports).toHaveLength(1);
    expect(reports?.[0]?.items).toHaveLength(2);
  });

  test("anything else is not a reading", () => {
    expect(reportsIn("I cannot see the picture", hints)).toBeNull();
    expect(reportsIn("{broken", hints)).toBeNull();
    expect(reportsIn('{"reports":[]}', hints)).toEqual([]);
  });
});
