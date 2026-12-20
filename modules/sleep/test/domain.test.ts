import { describe, expect, test } from "bun:test";
import { averagesOf } from "../src/domain/averages.ts";
import type { BusyEvent } from "../src/domain/day-facts.ts";
import { faultOf, mergeRecord, type Night, recordOf } from "../src/domain/night.ts";
import { parseNight } from "../src/domain/parse-text.ts";
import { findPatterns } from "../src/domain/patterns.ts";
import { scored, scoreOf } from "../src/domain/score.ts";
import { planTonight, type TonightInput } from "../src/domain/tonight.ts";
import { nightsIn } from "../src/domain/vision.ts";
import { bedDay, spanOf } from "../src/shared/clock.ts";
import { shiftDay } from "../src/shared/days.ts";
import type { NightFields } from "../src/shared/input.ts";

const TODAY = "2026-12-03";

function night(back: number, fields: Partial<NightFields> = {}): Night {
  const record = recordOf({
    date: shiftDay(TODAY, -back),
    bedTime: "23:00",
    wakeTime: "07:00",
    ...fields,
  });
  const asleep = record.asleepMinutes ?? spanOf(record.bedTime ?? "", record.wakeTime ?? "");
  return { ...record, id: crypto.randomUUID(), source: "manual", asleep };
}

describe("the clock of a night", () => {
  test("counts across midnight and tells the day of going to bed", () => {
    expect(spanOf("23:30", "07:15")).toBe(465);
    expect(spanOf("01:00", "08:00")).toBe(420);
    expect(bedDay(TODAY, "23:30", "07:15")).toBe("2026-12-02");
    expect(bedDay(TODAY, "01:00", "08:00")).toBe(TODAY);
  });

  test("a merge keeps what is known and forgets a length told for other hours", () => {
    const before = recordOf({
      date: TODAY,
      bedTime: "23:00",
      wakeTime: "07:00",
      asleepMinutes: 450,
    });
    expect(mergeRecord(before, { date: TODAY, feeling: 4 }).asleepMinutes).toBe(450);
    expect(mergeRecord(before, { date: TODAY, wakeTime: "06:00" }).asleepMinutes).toBeNull();
  });

  test("a time told after the length adds to it, unless the length no longer fits", () => {
    const before = recordOf({ date: TODAY, asleepMinutes: 420 });
    const half = mergeRecord(before, { date: TODAY, bedTime: "23:00" });
    expect(half).toMatchObject({ bedTime: "23:00", asleepMinutes: 420 });
    expect(faultOf(half)).toBeNull();
    expect(mergeRecord(half, { date: TODAY, bedTime: "23:30" }).asleepMinutes).toBe(420);
    expect(mergeRecord(half, { date: TODAY, wakeTime: "07:00" }).asleepMinutes).toBe(420);
    expect(mergeRecord(half, { date: TODAY, wakeTime: "05:00" }).asleepMinutes).toBeNull();
  });

  test("a shorter night forgets the phases that outgrew it", () => {
    const before = recordOf({
      date: TODAY,
      bedTime: "23:00",
      wakeTime: "07:00",
      deepMinutes: 90,
      lightMinutes: 350,
    });
    const shorter = mergeRecord(before, { date: TODAY, wakeTime: "04:00" });
    expect(shorter).toMatchObject({ deepMinutes: null, lightMinutes: null });
    expect(faultOf(shorter)).toBeNull();
    expect(mergeRecord(before, { date: TODAY, wakeTime: "06:50" }).deepMinutes).toBe(90);
  });

  test("figures that do not fit are refused", () => {
    const bad: NightFields[] = [
      { date: TODAY },
      { date: TODAY, bedTime: "23:00" },
      { date: TODAY, bedTime: "23:00", wakeTime: "23:00" },
      { date: TODAY, bedTime: "23:00", wakeTime: "05:00", asleepMinutes: 500 },
      { date: TODAY, asleepMinutes: 300, deepMinutes: 200, remMinutes: 200 },
      { date: TODAY, asleepMinutes: 300, heartRateAvg: 50, heartRateMin: 70 },
    ];
    for (const fields of bad) expect(faultOf(recordOf(fields))).not.toBeNull();
  });
});

describe("the score", () => {
  test("a full steady night with deep sleep and few wakings is good", () => {
    const usual = [1, 2, 3, 4].map((back) => night(back));
    const found = scoreOf(
      night(0, { deepMinutes: 90, awakenings: 1, awakeMinutes: 10 }),
      usual,
      480,
    );
    expect(found.parts.map((part) => part.key)).toEqual([
      "duration",
      "regularity",
      "deep",
      "continuity",
    ]);
    expect(found.score).toBeGreaterThanOrEqual(95);
    expect(found.level).toBe("good");
    expect(found.missing).toEqual([]);
  });

  test("parts without figures are left out rather than counted as zero", () => {
    const found = scoreOf(night(0, { bedTime: null, wakeTime: null, asleepMinutes: 480 }), [], 480);
    expect(found.score).toBe(100);
    expect(found.missing).toEqual(["regularity", "deep", "continuity"]);
  });

  test("a short night at an unusual hour scores poorly and says why", () => {
    const usual = [1, 2, 3].map((back) => night(back));
    const found = scoreOf(night(0, { bedTime: "03:00", wakeTime: "07:00" }), usual, 480);
    expect(found.level).toBe("poor");
    const regular = found.parts.find((part) => part.key === "regularity");
    expect(regular).toMatchObject({ bedOff: 240, wakeOff: 0 });
  });

  test("averages take the usual hours across midnight", () => {
    const nights = scored(
      [
        night(2, { bedTime: "23:30" }),
        night(1, { bedTime: "00:30" }),
        night(0, { bedTime: "00:00" }),
      ],
      480,
    );
    expect(averagesOf(nights)).toMatchObject({ nights: 3, bedTime: "00:00", bedSpread: 20 });
    expect(averagesOf([])).toBeNull();
  });
});

const tonight = (changes: Partial<TonightInput> = {}): TonightInput => ({
  today: TODAY,
  targetMinutes: 480,
  latency: 15,
  prep: 60,
  wakeSetting: "07:30",
  nights: [],
  morning: null,
  evening: null,
  tasks: null,
  hardToday: false,
  workoutTomorrow: null,
  ...changes,
});

describe("tonight", () => {
  test("counts back from the usual morning", () => {
    expect(planTonight(tonight())).toMatchObject({
      bedTime: "23:15",
      wakeTime: "07:30",
      wakeFrom: "setting",
      early: false,
      reasons: [],
    });
  });

  test("an early meeting moves the morning and the bedtime", () => {
    const plan = planTonight(tonight({ morning: { title: "Acme standup", time: "07:00" } }));
    expect(plan).toMatchObject({ wakeTime: "06:00", bedTime: "21:45", early: true });
    expect(plan.reasons[0]).toEqual({ kind: "event", title: "Acme standup", time: "07:00" });
  });

  test("a late morning event changes nothing", () => {
    const plan = planTonight(tonight({ morning: { title: "Lunch", time: "11:30" } }));
    expect(plan).toMatchObject({ bedTime: "23:15", early: false });
  });

  test("takes the usual hour from the nights, or assumes one", () => {
    const nights = [1, 2, 3].map((back) => night(back, { wakeTime: "06:40" }));
    expect(planTonight(tonight({ wakeSetting: null, nights })).wakeFrom).toBe("usual");
    expect(planTonight(tonight({ wakeSetting: null }))).toMatchObject({
      wakeFrom: "default",
      wakeTime: "07:30",
    });
  });

  test("short nights and a hard day ask for an earlier hour, capped at one hour", () => {
    const nights = [0, 1].map((back) => night(back, { asleepMinutes: 300 }));
    const plan = planTonight(
      tonight({ nights, hardToday: true, workoutTomorrow: { start: null } }),
    );
    expect(plan.bedTime).toBe("22:15");
    expect(plan.reasons.map((reason) => reason.kind)).toEqual([
      "debt",
      "load",
      "workoutTomorrow",
      "easier",
    ]);
  });

  test("an evening that runs late says how much sleep is left", () => {
    const plan = planTonight(tonight({ evening: { title: "Concert", until: "00:00" } }));
    expect(plan.reasons).toEqual([
      { kind: "busyEvening", title: "Concert", until: "00:00", sleep: 405 },
    ]);
  });

  test("notices a row of very short nights", () => {
    const nights = [0, 1, 2, 3, 4].map((back) => night(back, { asleepMinutes: 320 }));
    expect(planTonight(tonight({ nights })).shortStreak).toBe(true);
  });
});

describe("patterns", () => {
  // nights after an evening with a late event are an hour shorter
  const nights = scored(
    Array.from({ length: 10 }, (_, back) =>
      night(back, { asleepMinutes: back % 2 === 0 ? 360 : 440 }),
    ),
    480,
  );
  const events: BusyEvent[] = [0, 2, 4, 6, 8].map((back) => ({
    title: "Late",
    start: `${shiftDay(TODAY, -back - 1)}T20:00`,
    end: `${shiftDay(TODAY, -back - 1)}T22:30`,
    minutes: 150,
  }));

  test("compares the sides with their numbers and says which way", () => {
    const found = findPatterns(nights, { training: null, events });
    const late = found.findings.find((item) => item.factor === "lateEvent");
    expect(late).toMatchObject({
      verdict: "shorter",
      with: { nights: 5, asleep: 360 },
      without: { nights: 5, asleep: 440 },
    });
    expect(late?.examples).toHaveLength(4);
    expect(found.unavailable).toEqual(["sport"]);
  });

  test("a side with too few nights waits", () => {
    const found = findPatterns(nights.slice(0, 5), { training: new Map(), events: null });
    expect(found.waiting).toContainEqual({ factor: "workout", with: 0, without: 5 });
    expect(found.unavailable).toEqual(["calendar"]);
  });
});

describe("a night told without a model", () => {
  test.each([
    ["23:30-7:15", { date: TODAY, bedTime: "23:30", wakeTime: "07:15" }],
    [
      "лег в 1:00 встал в 8.00 4/5",
      { date: TODAY, bedTime: "01:00", wakeTime: "08:00", feeling: 4 },
    ],
    ["7ч 20м вчера", { date: "2026-12-02", asleepMinutes: 440 }],
    [
      "2026-12-01 00:10 06:50 оценка 2",
      { date: "2026-12-01", bedTime: "00:10", wakeTime: "06:50", feeling: 2 },
    ],
    ["slept 6h 30m today", { date: TODAY, asleepMinutes: 390 }],
  ] satisfies Array<[string, NightFields]>)("%s", (text, fields) => {
    expect(parseNight(text, TODAY)).toEqual({ fields, unread: [] });
  });

  test("what cannot be read is named", () => {
    expect(parseNight("23:30 7:00 много кофе", TODAY).unread).toEqual(["много кофе"]);
    expect(parseNight("99:00-7:00", TODAY).unread).toContain("99:00");
  });
});

describe("a reading of the model", () => {
  const hints = { today: TODAY, date: TODAY };

  test("keeps the figures of a night and drops what cannot be", () => {
    const answer = `Here: {"nights":[{"date":null,"bedTime":"23:48","wakeTime":"7:05","asleepMinutes":"6 h 52 min",
      "deepMinutes":900,"remMinutes":500,"heartRateAvg":54,"awakenings":2}]}`;
    expect(nightsIn(answer, hints)).toEqual([
      {
        date: TODAY,
        bedTime: "23:48",
        wakeTime: "07:05",
        asleepMinutes: 412,
        awakenings: 2,
        heartRateAvg: 54,
      },
    ]);
  });

  test("a misread pulse does not take the phases with it", () => {
    const answer =
      '{"nights":[{"asleepMinutes":400,"deepMinutes":60,"heartRateAvg":50,"heartRateMin":70}]}';
    expect(nightsIn(answer, hints)).toEqual([{ date: TODAY, asleepMinutes: 400, deepMinutes: 60 }]);
  });

  test("a day ahead is not believed and an empty night is skipped", () => {
    const answer = '{"nights":[{"date":"2027-01-01","asleepMinutes":400},{"date":"2026-12-01"}]}';
    expect(nightsIn(answer, hints)).toEqual([{ date: TODAY, asleepMinutes: 400 }]);
  });

  test("not JSON is not a reading", () => {
    expect(nightsIn("I cannot see it", hints)).toBeNull();
    expect(nightsIn("{oops}", hints)).toBeNull();
    expect(nightsIn('{"nights":[]}', hints)).toEqual([]);
  });
});
