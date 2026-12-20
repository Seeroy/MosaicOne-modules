import { daysBetween, dayText } from "../../../shared/days.ts";

const NEAR = ["today", "yesterday", "dayBefore"] as const;

/** `Сегодня`, `Вчера`, else the weekday */
export function dayLabel(
  day: string,
  today: string,
  locale: string,
  t: (key: string) => string,
): string {
  const near = NEAR[daysBetween(day, today)];
  if (near === "today") return t("gym.days.today");
  if (near === "yesterday") return t("gym.days.yesterday");
  if (near === "dayBefore") return t("gym.days.dayBefore");
  return dayText(day, locale, { weekday: "long" });
}
