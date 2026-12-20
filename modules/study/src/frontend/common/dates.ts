const DAY_MS = 86_400_000;

const utc = (date: string): Date => new Date(`${date}T00:00:00Z`);

const part = (date: string, locale: string, options: Intl.DateTimeFormatOptions): string =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(utc(date));

export const daysBetween = (from: string, to: string): number =>
  Math.round((utc(to).getTime() - utc(from).getTime()) / DAY_MS);

export const dayNumber = (date: string): string => String(Number(date.slice(8, 10)));

export const monthShort = (date: string, locale: string): string =>
  part(date, locale, { month: "short" }).replace(".", "");

export const weekday = (date: string, locale: string): string =>
  part(date, locale, { weekday: "short" });

/** "пт, 12 декабря" */
export const longDay = (date: string, locale: string): string =>
  part(date, locale, { weekday: "short", day: "numeric", month: "long" });

/** "12 дек." */
export const shortDay = (date: string, locale: string): string =>
  part(date, locale, { day: "numeric", month: "short" });
