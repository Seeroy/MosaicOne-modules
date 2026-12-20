import { DAY_MS } from "../shared/days.ts";
import type { Season } from "../shared/kinds.ts";

export interface Mount {
  mountedAt: Date;
  mountedOdometer: number;
  removedAt: Date | null;
  removedOdometer: number | null;
}

/** what was on the set before the journal plus every stay on the car, the running one up to now */
export function tireMileage(
  initial: number,
  mounts: readonly Mount[],
  odometer: number | null,
): number {
  return mounts.reduce((total, mount) => {
    const end = mount.removedOdometer ?? odometer;
    return end !== null && end > mount.mountedOdometer
      ? total + end - mount.mountedOdometer
      : total;
  }, initial);
}

/** the Monday of the ISO week a DOT code names */
export function dotDate(week: number | null, year: number | null): Date | null {
  if (!year) return null;
  if (!week) return new Date(Date.UTC(year, 0, 1));
  const january4 = new Date(Date.UTC(year, 0, 4));
  const firstMonday = january4.getTime() - ((january4.getUTCDay() + 6) % 7) * DAY_MS;
  return new Date(firstMonday + (week - 1) * 7 * DAY_MS);
}

export const tireAgeYears = (produced: Date | null, now: Date): number | null =>
  produced ? (now.getTime() - produced.getTime()) / (365.25 * DAY_MS) : null;

// points after which tyres are worth a look: the practice of makers and shops, not the law
export const AGE_CHECK_YEARS = 6;
export const AGE_MAX_YEARS = 10;
export const MILEAGE_CHECK_KM: Record<Season, number> = {
  summer: 50_000,
  winter: 40_000,
  all_season: 45_000,
};

export type TireWarning =
  | { code: "too_old" | "aging"; level: "danger" | "warn"; years: number }
  | { code: "worn"; level: "warn"; km: number }
  | { code: "studs_in_summer" | "summer_in_winter"; level: "danger" };

export interface TireFacts {
  season: Season;
  studded: boolean | null;
  mileage: number;
  ageYears: number | null;
  mounted: boolean;
}

/** `month` is the owner's, 1 to 12 */
export function tireWarnings(facts: TireFacts, month: number): TireWarning[] {
  const warnings: TireWarning[] = [];
  if (facts.ageYears !== null) {
    const years = Math.floor(facts.ageYears);
    if (facts.ageYears >= AGE_MAX_YEARS) warnings.push({ code: "too_old", level: "danger", years });
    else if (facts.ageYears >= AGE_CHECK_YEARS) {
      warnings.push({ code: "aging", level: "warn", years });
    }
  }
  if (facts.mileage >= MILEAGE_CHECK_KM[facts.season]) {
    warnings.push({ code: "worn", level: "warn", km: facts.mileage });
  }
  // technical regulation of the customs union: no studs in summer, no summer tyres in winter
  if (facts.mounted) {
    if (month >= 6 && month <= 8 && facts.studded) {
      warnings.push({ code: "studs_in_summer", level: "danger" });
    }
    if ((month === 12 || month <= 2) && facts.season === "summer") {
      warnings.push({ code: "summer_in_winter", level: "danger" });
    }
  }
  return warnings;
}

const LIFE_KM: Record<Season, number> = { summer: 60_000, winter: 50_000, all_season: 55_000 };
const STUDDED_LIFE_KM = 45_000;

export interface TireCondition {
  /** 0 to 100 in steps of five: a rough estimate, not a measured tread */
  percent: number;
  level: "good" | "fair" | "poor";
  limitedBy: "mileage" | "age";
}

export function tireCondition(
  season: Season,
  studded: boolean | null,
  mileage: number,
  ageYears: number | null,
): TireCondition {
  const life = season === "winter" && studded ? STUDDED_LIFE_KM : LIFE_KM[season];
  const byMileage = 1 - mileage / life;
  const byAge = ageYears === null ? 1 : 1 - ageYears / AGE_MAX_YEARS;
  const left = Math.max(0, Math.min(1, byMileage, byAge));
  const percent = Math.round((left * 100) / 5) * 5;
  return {
    percent,
    level: percent >= 70 ? "good" : percent >= 40 ? "fair" : "poor",
    limitedBy: byAge < byMileage ? "age" : "mileage",
  };
}
