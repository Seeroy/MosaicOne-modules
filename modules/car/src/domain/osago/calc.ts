import { addDays } from "@mosaic/sdk";
import { addMonthsToDay } from "../../shared/days.ts";
import {
  DEFAULT_KBM_CLASS,
  KBM_CLASSES,
  KBM_TRANSITIONS,
  KBM_VALUE,
  type KbmClass,
  KM_TABLE,
  KO_LIMITED,
  KO_UNLIMITED_PERSON,
  KS_TABLE,
  KVS_EXPERIENCE_BOUNDS,
  KVS_TABLE,
  TB_MAX,
  TB_MIN,
} from "./tariffs.ts";

// the coefficients of OSAGO by appendix 4 of the directive; days are YYYY-MM-DD

/** the class when the owner only knows the coefficient */
export const kbmClassByValue = (value: number): KbmClass | null =>
  KBM_CLASSES.find((item) => Math.abs(KBM_VALUE[item] - value) < 0.005) ?? null;

// a period runs from 1 April to 31 March and is named by the year it starts in
export const kbmPeriodYear = (day: string): number =>
  Number(day.slice(0, 4)) - (day.slice(5, 7) >= "04" ? 0 : 1);

export const kbmPeriodStart = (year: number): string => `${year}-04-01`;

export interface KbmHistory {
  knownClass: KbmClass | null;
  knownPeriodYear: number | null;
  /** days of payouts caused by the driver */
  claims: readonly string[];
}

export function kbmClassFor(history: KbmHistory, target: number): KbmClass {
  let current = history.knownClass ?? DEFAULT_KBM_CLASS;
  let year = history.knownPeriodYear ?? target;
  // the past before the known class cannot be restored
  while (year < target) {
    const claims = history.claims.filter((day) => kbmPeriodYear(day) === year).length;
    current = KBM_TRANSITIONS[current][Math.min(claims, 4)] ?? current;
    year += 1;
  }
  return current;
}

export function fullYears(from: string, to: string): number {
  const years = Number(to.slice(0, 4)) - Number(from.slice(0, 4));
  return Math.max(0, to.slice(5) < from.slice(5) ? years - 1 : years);
}

export function kvsFor(age: number, experience: number): number {
  const row = KVS_TABLE.findLast(([youngest]) => age >= youngest) ?? KVS_TABLE[0];
  if (!row) return 1;
  const column = KVS_EXPERIENCE_BOUNDS.filter((bound) => experience >= bound).length;
  return row[1][Math.min(column, row[1].length - 1)] ?? 1;
}

export const kmFor = (powerHp: number): number =>
  KM_TABLE.find(([limit]) => powerHp <= limit)?.[1] ?? 1.6;
export const ksFor = (months: number): number =>
  KS_TABLE.find(([limit]) => months <= limit)?.[1] ?? 1;

export interface DriverFacts {
  name: string;
  birthDate: string | null;
  licenseSince: string | null;
  kbm: KbmHistory;
}

export interface OsagoInput {
  /** the first day of the cover: age, experience and the period are counted for it */
  startsOn: string;
  unlimitedDrivers: boolean;
  drivers: readonly DriverFacts[];
  powerHp: number | null;
  usageMonths: number | null;
  kt: number | null;
}

export interface DriverFactors {
  name: string;
  kbmClass: KbmClass;
  kbm: number;
  kvs: number | null;
  age: number | null;
  experience: number | null;
}

export type Missing =
  | { code: "birth_date" | "license"; name: string }
  | { code: "drivers" | "power" | "territory" };

export interface Factors {
  kt: number | null;
  kbm: number;
  kvs: number;
  ko: number;
  km: number | null;
  ks: number;
  drivers: DriverFactors[];
  missing: Missing[];
}

export function osagoFactors(input: OsagoInput): Factors {
  const year = kbmPeriodYear(input.startsOn);
  const missing: Missing[] = [];
  const drivers = input.drivers.map((driver): DriverFactors => {
    const kbmClass = kbmClassFor(driver.kbm, year);
    const age = driver.birthDate ? fullYears(driver.birthDate, input.startsOn) : null;
    const experience = driver.licenseSince ? fullYears(driver.licenseSince, input.startsOn) : null;
    if (age === null) missing.push({ code: "birth_date", name: driver.name });
    if (experience === null) missing.push({ code: "license", name: driver.name });
    return {
      name: driver.name,
      kbmClass,
      kbm: KBM_VALUE[kbmClass],
      kvs: age !== null && experience !== null ? kvsFor(age, experience) : null,
      age,
      experience,
    };
  });

  // without a list: the third class and no age coefficient; with one: the worst of the listed
  let kbm = KBM_VALUE[DEFAULT_KBM_CLASS];
  let kvs = 1;
  if (!input.unlimitedDrivers) {
    if (drivers.length === 0) missing.push({ code: "drivers" });
    else kbm = Math.max(...drivers.map((driver) => driver.kbm));
    const known = drivers.flatMap((driver) => (driver.kvs === null ? [] : [driver.kvs]));
    if (known.length > 0) kvs = Math.max(...known);
  }
  if (input.powerHp === null) missing.push({ code: "power" });
  if (input.kt === null) missing.push({ code: "territory" });
  return {
    kt: input.kt,
    kbm,
    kvs,
    ko: input.unlimitedDrivers ? KO_UNLIMITED_PERSON : KO_LIMITED,
    km: input.powerHp === null ? null : kmFor(input.powerHp),
    ks: ksFor(input.usageMonths ?? 12),
    drivers,
    missing,
  };
}

/** every coefficient but the base rate, null without the territory or the power */
export const factorsProduct = (factors: Factors): number | null =>
  factors.kt === null || factors.km === null
    ? null
    : factors.kt * factors.kbm * factors.kvs * factors.ko * factors.km * factors.ks;

/** the base rate of the insurer, restored from what was paid */
export function impliedBaseRate(premium: number, factors: Factors) {
  const product = factorsProduct(factors);
  if (!product) return null;
  const tb = premium / product;
  // outside the corridor of the Bank of Russia one of the coefficients is wrong
  return { tb, plausible: tb >= TB_MIN * 0.98 && tb <= TB_MAX * 1.02 };
}

/** the same base rate when it is known, the corridor otherwise; roubles */
export function forecastPremium(factors: Factors, baseRate: number | null) {
  const product = factorsProduct(factors);
  if (!product) return null;
  return {
    expected: baseRate === null ? null : baseRate * product,
    min: TB_MIN * product,
    max: TB_MAX * product,
  };
}

/** a standard policy ends a day short of a year after it starts */
export const defaultPolicyEnd = (startsOn: string): string =>
  addDays(addMonthsToDay(startsOn, 12), -1);

export function analyzeOsago(
  policy: Omit<OsagoInput, "startsOn"> & {
    startsOn: string;
    endsOn: string;
    /** roubles */
    premium: number | null;
  },
  today: string,
) {
  const current = osagoFactors(policy);
  const baseRate = policy.premium === null ? null : impliedBaseRate(policy.premium, current);
  const next = addDays(policy.endsOn, 1);
  // a cover that is long over is renewed from today
  const startsOn = next < today ? today : next;
  const factors = osagoFactors({ ...policy, startsOn });
  return {
    current,
    baseRate,
    renewal: {
      startsOn,
      factors,
      premium: forecastPremium(factors, baseRate?.plausible ? baseRate.tb : null),
    },
  };
}

/** the class now and from the next 1 April, if nothing is paid out for the driver until then */
export function driverClasses(driver: DriverFacts, today: string) {
  const year = kbmPeriodYear(today);
  const of = (period: number) => {
    const kbmClass = kbmClassFor(driver.kbm, period);
    return { periodYear: period, kbmClass, kbm: KBM_VALUE[kbmClass] };
  };
  return {
    now: of(year),
    next: { ...of(year + 1), startsOn: kbmPeriodStart(year + 1) },
    // nobody named the class, the third is assumed
    assumed: driver.kbm.knownClass === null,
  };
}
