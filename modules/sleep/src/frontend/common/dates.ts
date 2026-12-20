const read = (day: string, locale: string, options: Intl.DateTimeFormatOptions): string =>
  new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options })
    .format(new Date(`${day}T00:00:00Z`))
    // the short month of Russian ends in a full stop that reads as noise in a label
    .replace(/\.$/, "");

export const dayShort = (day: string, locale: string): string =>
  read(day, locale, { day: "numeric", month: "short" });

export const dayLong = (day: string, locale: string): string =>
  read(day, locale, { weekday: "long", day: "numeric", month: "long" });

export const dayRow = (day: string, locale: string): string =>
  read(day, locale, { weekday: "short", day: "numeric", month: "long" });

export const weekdayShort = (day: string, locale: string): string =>
  read(day, locale, { weekday: "short" });
