/** counted words of the gym, the same on the screens, in the bot and on the cards */

type Forms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

const plural = (locale: string, n: number, forms: Forms): string =>
  `${n} ${forms[new Intl.PluralRules(locale).select(n)] ?? forms.other}`;

export const visitsText = (n: number, locale: string): string =>
  locale === "en"
    ? plural("en", n, { one: "visit", other: "visits" })
    : plural("ru", n, { one: "посещение", few: "посещения", other: "посещений" });

export const daysText = (n: number, locale: string): string =>
  locale === "en"
    ? plural("en", n, { one: "day", other: "days" })
    : plural("ru", n, { one: "день", few: "дня", other: "дней" });
