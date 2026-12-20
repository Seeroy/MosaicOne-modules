import { describe, expect, test } from "bun:test";
import { findSimilar, warningsFor } from "../src/domain/checks.ts";
import { averageConsumption, calculateConsumption, type Fill } from "../src/domain/consumption.ts";
import { completeFuel, sumOfItems } from "../src/domain/fuel-sums.ts";
import { fuelLevel, daysForKm, kmPerDay, periodPace } from "../src/domain/pace.ts";
import { dueStatus } from "../src/domain/reminder-status.ts";
import { compareStations, stationBrand } from "../src/domain/stations.ts";
import {
  dotDate,
  tireAgeYears,
  tireCondition,
  tireMileage,
  tireWarnings,
} from "../src/domain/tires.ts";
import { DAY_MS } from "../src/shared/days.ts";

const day = (iso: string): Date => new Date(`${iso}T00:00:00Z`);
const january = (date: number): Date => new Date(Date.UTC(2026, 0, date));

const fill = (
  date: number,
  odometer: number | null,
  liters: number,
  fullTank = true,
  missedPrevious = false,
): Fill => ({
  id: `fill-${date}`,
  at: january(date),
  odometer,
  volumeMl: liters * 1000,
  fullTank,
  missedPrevious,
  onboardConsumption: null,
});

describe("consumption from full tank to full tank", () => {
  test("two full tanks", () => {
    const result = calculateConsumption([fill(1, 1000, 40), fill(5, 1500, 40)]);
    expect(result.segments).toHaveLength(1);
    expect(result.average).toBeCloseTo(8);
  });

  test("partial fills add up inside a segment, in the order of their dates", () => {
    const fills = [fill(5, 1500, 30), fill(3, 1200, 10, false), fill(1, 1000, 40)];
    const result = calculateConsumption(fills);
    expect(result.segments[0]?.volumeMl).toBe(40_000);
    expect(result.average).toBeCloseTo(8);
  });

  test("a missed fill breaks the chain", () => {
    const result = calculateConsumption([
      fill(1, 1000, 40),
      fill(5, 1500, 40, true, true),
      fill(9, 2000, 45),
    ]);
    expect(result.segments).toHaveLength(1);
    expect(result.last).toBeCloseTo(9);
  });

  test("a fill without the odometer before the first full one does no harm", () => {
    const fills = [fill(1, null, 20, false), fill(2, 1000, 40), fill(6, 1500, 40)];
    expect(calculateConsumption(fills).average).toBeCloseTo(8);
  });

  test("no full tanks, no consumption", () => {
    expect(calculateConsumption([fill(1, 1000, 10, false)]).average).toBeNull();
  });

  test("the modes of the average", () => {
    const summary = calculateConsumption([
      fill(1, 1000, 40),
      fill(5, 1500, 40),
      fill(20, 2000, 50),
    ]);
    expect(averageConsumption(summary, "all", january(22))).toBeCloseTo(9);
    expect(averageConsumption(summary, "last_fill", january(22))).toBeCloseTo(10);
    expect(averageConsumption(summary, "last_month", day("2026-02-15"))).toBeCloseTo(10);
  });
});

describe("filling stations", () => {
  test("known chains however they are written", () => {
    expect(stationBrand("Лукойл №123")).toBe("Лукойл");
    expect(stationBrand("LUKOIL, Acme avenue 10")).toBe("Лукойл");
    expect(stationBrand("shell")).toBe("Shell");
    expect(stationBrand("АЗС BP")).toBe("BP");
  });

  test("short names only as whole words, unknown ones only when called a station", () => {
    expect(stationBrand("Ремонтнк")).toBeNull();
    expect(stationBrand("АЗС «Ромашка» №7, трасса")).toBe("Ромашка");
    expect(stationBrand("ул. Примерная 5")).toBeNull();
    expect(stationBrand(null)).toBeNull();
  });

  test("consumption goes to the chain whose fuel was in the tank", () => {
    const placed = [
      [1, 1000, 40, "Лукойл", true],
      [5, 1500, 40, "Роснефть", true],
      [9, 2000, 35, "Лукойл", true],
      [10, 2100, 10, "Shell", false],
      [14, 2500, 40, "Лукойл", true],
    ] as const;
    const fills = placed.map(([date, odometer, liters, place, full]) => ({
      ...fill(date, odometer, liters, full),
      place,
      cost: liters * 6000,
    }));
    const stations = compareStations(fills, calculateConsumption(fills).segments, {});
    const of = (name: string) => stations.find((station) => station.name === name);
    expect(of("Лукойл")).toMatchObject({ fills: 3, pricePerLiter: 6000 });
    expect(of("Лукойл")?.litersPer100).toBeCloseTo(8);
    expect(of("Роснефть")?.litersPer100).toBeCloseTo(7);
    expect(of("Shell")?.litersPer100).toBeNull();
  });
});

const NOW = day("2026-10-19");
const ago = (days: number): Date => new Date(NOW.getTime() - days * DAY_MS);

describe("pace of driving", () => {
  test("between the first and the last reading", () => {
    const readings = [
      { at: ago(20), odometer: 10_000 },
      { at: ago(10), odometer: 10_500 },
    ];
    expect(kmPerDay(readings, null)).toBeCloseTo(50);
  });

  test("a reading before the window gives a point on its edge", () => {
    const readings = [
      { at: ago(100), odometer: 0 },
      { at: ago(50), odometer: 5000 },
      { at: ago(10), odometer: 9000 },
    ];
    expect(kmPerDay(readings, ago(90))).toBeCloseTo(100);
  });

  test("a short stretch, one reading and a rollback typo", () => {
    expect(kmPerDay([{ at: ago(5), odometer: 100 }], null)).toBeNull();
    expect(
      kmPerDay(
        [
          { at: ago(2), odometer: 100 },
          { at: ago(1), odometer: 400 },
        ],
        null,
      ),
    ).toBeNull();
    const typo = [
      { at: ago(30), odometer: 10_000 },
      { at: ago(20), odometer: 1000 },
      { at: ago(10), odometer: 12_000 },
    ];
    expect(kmPerDay(typo, null)).toBeCloseTo(100);
    expect(daysForKm(1000, 50)).toBe(20);
    expect(daysForKm(1000, 0)).toBeNull();
  });

  test("spending is spread over the days since the first record when history is short", () => {
    const pace = periodPace(
      { readings: [], costs: [{ at: ago(5), cost: 100_000, fuel: true }], firstAt: ago(10) },
      ago(365),
      NOW,
    );
    expect(pace.since).toEqual(ago(10));
    expect(pace.costPerDay).toBe(10_000);
    expect(pace.kmPerDay).toBeNull();
  });
});

describe("fuel left in the tank", () => {
  const full = { at: ago(3), volumeMl: 20_000, odometer: 10_000, fullTank: true };
  const base = { fills: [full], tankLiters: 55, litersPer100: 10, currentOdometer: 10_300 };

  test("a full tank less what was burnt since", () => {
    expect(fuelLevel(base, 50)).toMatchObject({
      liters: 25,
      remainingKm: 250,
      fullKm: 550,
      days: 5,
    });
  });

  test("top-ups add up to the tank", () => {
    const fills = [
      full,
      { at: ago(2), volumeMl: 10_000, odometer: 10_200, fullTank: false },
      { at: ago(1), volumeMl: 30_000, odometer: 10_250, fullTank: false },
    ];
    expect(fuelLevel({ ...base, fills, currentOdometer: 10_350 }, null)).toMatchObject({
      liters: 45,
      days: null,
    });
  });

  test("never below zero, and a reason instead of a guess", () => {
    expect(fuelLevel({ ...base, currentOdometer: 20_000 }, 50)).toMatchObject({ remainingKm: 0 });
    expect(fuelLevel({ ...base, tankLiters: null }, 50)).toEqual({ issue: "no_tank" });
    expect(fuelLevel({ ...base, fills: [{ ...full, fullTank: false }] }, 50)).toEqual({
      issue: "no_full_fill",
    });
  });
});

describe("when maintenance is due", () => {
  const item = {
    intervalKm: 10_000,
    intervalMonths: null,
    lastDoneAt: null,
    lastDoneOdometer: 100_000,
    createdAt: ago(10),
  };

  test("in how many days the distance is covered", () => {
    expect(dueStatus(item, 105_000, "UTC", 100, NOW)).toMatchObject({ kmDays: 50, state: "ok" });
    expect(dueStatus(item, 105_000, "UTC", null, NOW).kmDays).toBeNull();
  });

  test("the days left are those of the calendar, whatever the hour", () => {
    const yearly = {
      ...item,
      intervalKm: null,
      intervalMonths: 12,
      lastDoneAt: new Date("2025-05-10T12:00:00Z"),
    };
    const at = (iso: string) => dueStatus(yearly, null, "UTC", null, new Date(iso));
    expect(at("2026-05-09T23:00:00Z")).toMatchObject({ daysLeft: 1, state: "soon" });
    expect(at("2026-05-10T01:00:00Z")).toMatchObject({ daysLeft: 0, state: "overdue" });
  });

  test("who drives a lot hears earlier, but not before the last quarter", () => {
    expect(dueStatus(item, 108_000, "UTC", 300, NOW).state).toBe("soon");
    expect(dueStatus(item, 107_000, "UTC", 300, NOW).state).toBe("ok");
    expect(dueStatus(item, 110_000, "UTC", null, NOW).state).toBe("overdue");
  });

  test("a short interval is not soon the moment it is made", () => {
    const short = { ...item, intervalKm: 500 };
    expect(dueStatus(short, 100_000, "UTC", null, NOW).state).toBe("ok");
    expect(dueStatus(short, 100_400, "UTC", null, NOW).state).toBe("soon");
    const monthly = { ...item, intervalKm: null, intervalMonths: 1, lastDoneAt: NOW };
    expect(dueStatus(monthly, null, "UTC", null, NOW).state).toBe("ok");
  });
});

const stay = (from: number, to: number | null) => ({
  mountedAt: day("2025-10-25"),
  mountedOdometer: from,
  removedAt: to === null ? null : day("2026-04-15"),
  removedOdometer: to,
});

describe("tyres", () => {
  test("the distance of the seasons adds up, the running one to the odometer of the car", () => {
    expect(tireMileage(1000, [stay(80_000, 86_500), stay(92_000, null)], 95_000)).toBe(10_500);
    expect(tireMileage(0, [stay(92_000, null)], null)).toBe(0);
  });

  test("DOT codes and age", () => {
    expect(dotDate(1, 2021)?.toISOString().slice(0, 10)).toBe("2021-01-04");
    expect(Math.floor(tireAgeYears(dotDate(23, 2018), day("2026-10-14")) ?? 0)).toBe(8);
  });

  test("warnings of season, age and distance", () => {
    const facts = {
      season: "winter",
      studded: true,
      mileage: 10_000,
      ageYears: 2,
      mounted: true,
    } as const;
    expect(tireWarnings(facts, 7).map((item) => item.code)).toEqual(["studs_in_summer"]);
    expect(tireWarnings({ ...facts, season: "summer", studded: false }, 1)[0]?.code).toBe(
      "summer_in_winter",
    );
    expect(
      tireWarnings({ ...facts, ageYears: 7, mileage: 45_000, mounted: false }, 10),
    ).toHaveLength(2);
    expect(tireWarnings(facts, 11)).toEqual([]);
  });

  test("condition by distance or age, whichever is worse", () => {
    expect(tireCondition("summer", false, 0, 0).percent).toBe(100);
    expect(tireCondition("winter", true, 22_500, 1).percent).toBe(50);
    expect(tireCondition("summer", false, 5000, 8)).toMatchObject({
      percent: 20,
      level: "poor",
      limitedBy: "age",
    });
    expect(tireCondition("summer", false, 90_000, 2).percent).toBe(0);
  });
});

describe("checks of a record", () => {
  test("two numbers of a fill give the third", () => {
    expect(completeFuel({ liters: 40, pricePerLiter: 60 })).toMatchObject({ cost: 2400 });
    expect(completeFuel({ cost: 2400, pricePerLiter: 60 })).toMatchObject({ liters: 40 });
    expect(sumOfItems([{ unitPrice: 100, quantity: 4 }, { unitPrice: 50 }])).toBe(450);
    expect(sumOfItems([{ unitPrice: 100 }, {}])).toBeUndefined();
  });

  test("a twin is the same type, close in time, with the same odometer or sum", () => {
    const saved = [
      { id: "a", type: "fuel", at: january(5), odometer: 1500, cost: 240_000 },
    ] as const;
    const draft = { type: "fuel", at: january(6), odometer: 1500, cost: null } as const;
    expect(findSimilar(draft, saved)?.id).toBe("a");
    expect(findSimilar({ ...draft, at: january(9) }, saved)).toBeUndefined();
    expect(findSimilar({ ...draft, id: "a" }, saved)).toBeUndefined();
    expect(findSimilar({ ...draft, type: "repair" }, saved)).toBeUndefined();
  });

  test("a strange odometer and an overfull tank are pointed out", () => {
    const around = { previous: 50_000, next: null, tankLiters: 50 };
    expect(warningsFor({ odometer: 40_000, liters: 70 }, around).map((item) => item.code)).toEqual([
      "tank_overflow",
      "odometer_below",
    ]);
    expect(warningsFor({ odometer: 80_000 }, around)[0]?.code).toBe("odometer_jump");
    expect(warningsFor({ odometer: 60_000 }, { ...around, next: 55_000 })[0]?.code).toBe(
      "odometer_above",
    );
  });
});
