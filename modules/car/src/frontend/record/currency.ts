/** the short sign of a currency, as a unit beside a field */
export const currencySign = (currency: string, locale: string): string =>
  new Intl.NumberFormat(locale === "en" ? "en-GB" : "ru-RU", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  })
    .formatToParts(0)
    .find((part) => part.type === "currency")?.value ?? currency;
