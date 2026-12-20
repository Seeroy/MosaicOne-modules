import type { FuelType } from "../../shared/kinds.ts";

const KEYS: Record<FuelType, string | null> = {
  petrol: "ai95",
  hybrid: "ai95",
  diesel: "diesel",
  lpg: "gas",
  electric: null,
};

/** the grade a fill of such a car most likely is */
export function gradeFor(fuel: FuelType | undefined, t: (key: string) => string): string {
  const key = fuel ? KEYS[fuel] : null;
  return key ? t(`grades.${key}`) : "";
}
