import { describe, expect, test } from "bun:test";
import {
  analyzeOsago,
  defaultPolicyEnd,
  forecastPremium,
  fullYears,
  impliedBaseRate,
  kbmClassByValue,
  kbmClassFor,
  kbmPeriodYear,
  kmFor,
  ksFor,
  kvsFor,
  osagoFactors,
} from "../src/domain/osago/calc.ts";
import { findTerritory } from "../src/domain/osago/territory.ts";

describe("the bonus-malus class", () => {
  test("a period starts on the first of April", () => {
    expect(kbmPeriodYear("2026-03-31")).toBe(2025);
    expect(kbmPeriodYear("2026-04-01")).toBe(2026);
  });

  test("without payouts the class grows by one a year, a payout drops it by the table", () => {
    const clean = { knownClass: "7", knownPeriodYear: 2025, claims: [] } as const;
    const paid = { ...clean, claims: ["2025-06-10"] };
    expect(kbmClassFor(clean, 2027)).toBe("9");
    expect(kbmClassFor(paid, 2026)).toBe("4");
    expect(kbmClassFor(paid, 2027)).toBe("5");
    expect(kbmClassFor({ ...clean, knownClass: "13" }, 2026)).toBe("13");
    expect(kbmClassFor({ knownClass: null, knownPeriodYear: null, claims: [] }, 2026)).toBe("3");
  });

  test("a class by the value of the coefficient", () => {
    expect(kbmClassByValue(0.78)).toBe("7");
    expect(kbmClassByValue(0.8)).toBeNull();
  });
});

describe("the other coefficients", () => {
  test("age, experience, power and months of use", () => {
    expect(fullYears("1990-10-15", "2026-10-14")).toBe(35);
    expect(fullYears("1990-10-14", "2026-10-14")).toBe(36);
    expect(kvsFor(19, 0)).toBe(2.27);
    expect(kvsFor(45, 20)).toBe(0.91);
    // the table has no cell for it, the last filled one applies
    expect(kvsFor(21, 6)).toBe(1.62);
    expect(kmFor(50)).toBe(0.6);
    expect(kmFor(151)).toBe(1.6);
    expect(ksFor(3)).toBe(0.5);
    expect(ksFor(12)).toBe(1);
  });

  test("the territory by a town or by a region alone", () => {
    expect(findTerritory("Пермь")).toEqual([{ label: "Пермский край, Пермь", kt: 1.6 }]);
    expect(findTerritory("г. Москва")).toEqual([{ label: "Москва", kt: 1.8 }]);
    expect(findTerritory("Пермский край")[0]?.kt).toBe(1.07);
  });
});

describe("a region with two names", () => {
  test("is found by either", () => {
    for (const place of ["Республика Адыгея", "Адыгея, Майкоп"]) {
      expect(findTerritory(place)).toMatchObject([{ kt: 1.24 }]);
    }
    expect(findTerritory("Якутия")).toHaveLength(1);
  });
});

describe("the estimate of a policy", () => {
  const driver = {
    name: "Alex",
    birthDate: "1990-05-01",
    licenseSince: "2010-06-01",
    kbm: { knownClass: "7" as const, knownPeriodYear: 2026, claims: [] },
  };
  const input = {
    startsOn: "2026-10-01",
    unlimitedDrivers: false,
    drivers: [driver],
    powerHp: 106,
    usageMonths: null,
    kt: 1.6,
  };

  test("a list of drivers takes the worst of them", () => {
    expect(osagoFactors(input)).toMatchObject({
      kbm: 0.78,
      kvs: 0.93,
      ko: 1,
      km: 1.2,
      missing: [],
    });
    expect(osagoFactors({ ...input, unlimitedDrivers: true })).toMatchObject({
      kbm: 1.17,
      kvs: 1,
      ko: 3.16,
    });
  });

  test("the base rate is restored from the premium and forecasts the renewal", () => {
    const factors = osagoFactors(input);
    const base = impliedBaseRate(7000, factors);
    expect(base?.plausible).toBe(true);
    expect(forecastPremium(factors, base?.tb ?? null)?.expected).toBeCloseTo(7000);
    const policy = { ...input, endsOn: "2027-09-30", premium: 7000 };
    const analysis = analyzeOsago(policy, "2026-12-03");
    expect(analysis.renewal.startsOn).toBe("2027-10-01");
    expect(analyzeOsago(policy, "2028-03-01").renewal.startsOn).toBe("2028-03-01");
    expect(analysis.renewal.premium?.expected).toBeGreaterThan(0);
    expect(defaultPolicyEnd("2026-10-01")).toBe("2027-09-30");
  });
});
