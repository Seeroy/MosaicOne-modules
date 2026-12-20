const UNITS = { ru: { hours: "ч", minutes: "мин" }, en: { hours: "h", minutes: "min" } } as const;

/** `200` as `3 ч 20 мин`, the zero part left out */
export function formatDuration(minutes: number, locale: string): string {
  const units = UNITS[locale === "en" ? "en" : "ru"];
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} ${units.minutes}`;
  const whole = `${hours} ${units.hours}`;
  return rest === 0 ? whole : `${whole} ${rest} ${units.minutes}`;
}

/** Hours with one decimal, for charts and meters */
export const toHours = (minutes: number): number => Math.round(minutes / 6) / 10;
