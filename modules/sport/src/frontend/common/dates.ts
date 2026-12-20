import { dayText } from "../../shared/days.ts";

export { dayText };

export const weekdayName = (day: string, locale: string): string =>
  dayText(day, locale, { weekday: "short" });

/** 1 is Monday; 2026-01-05 was one */
export const weekdayLabel = (weekday: number, locale: string): string =>
  dayText(`2026-01-${String(4 + weekday).padStart(2, "0")}`, locale, { weekday: "long" });
