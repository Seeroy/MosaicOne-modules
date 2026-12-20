const tag = (locale: string): string => (locale === "en" ? "en-GB" : "ru-RU");

export const number = (value: number, locale: string, digits = 0): string =>
  new Intl.NumberFormat(tag(locale), { maximumFractionDigits: digits }).format(value);

export const money = (value: number, currency: string, locale: string): string =>
  new Intl.NumberFormat(tag(locale), {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value);

/** a day or a moment of the owner's wall clock, shown without moving it to another zone */
export const dayText = (value: string, locale: string): string =>
  new Intl.DateTimeFormat(tag(locale), {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));

/** money without the small change, for large figures */
export const wholeMoney = (value: number, currency: string, locale: string): string =>
  money(Math.round(value), currency, locale);

/** the name of a month given as YYYY-MM */
export const monthName = (key: string, locale: string, month: "long" | "short" = "long"): string =>
  new Intl.DateTimeFormat(tag(locale), {
    timeZone: "UTC",
    month,
    ...(month === "long" && { year: "numeric" }),
  }).format(new Date(`${key}-01T00:00:00Z`));

/** a day without its year while that is the present one */
export const shortDay = (value: string, locale: string, now: Date = new Date()): string =>
  value.startsWith(`${now.getFullYear()}-`)
    ? new Intl.DateTimeFormat(tag(locale), {
        timeZone: "UTC",
        day: "numeric",
        month: "short",
      }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`))
    : dayText(value, locale);

/** the name of a month of the present year without the year */
export const monthTitle = (key: string, locale: string, now: Date = new Date()): string =>
  key.startsWith(`${now.getFullYear()}-`)
    ? new Intl.DateTimeFormat(tag(locale), { timeZone: "UTC", month: "long" }).format(
        new Date(`${key}-01T00:00:00Z`),
      )
    : monthName(key, locale);
