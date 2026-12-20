export function currencyFormat(currency: string, locale?: string): Intl.NumberFormat {
  return new Intl.NumberFormat(locale, { style: "currency", currency });
}

export function minorFactor(currency: string): number {
  return 10 ** (currencyFormat(currency).resolvedOptions().maximumFractionDigits ?? 2);
}

export function showMoney(amount: number, currency: string, locale?: string): string {
  return currencyFormat(currency, locale).format(amount / minorFactor(currency));
}

/** a price typed by a person, in the whole units of the currency */
export function readMoney(value: string, currency: string): number | undefined {
  const match = /^(\d+)(?:[.,](\d+))?$/.exec(value.trim());
  if (!match) return undefined;
  const factor = minorFactor(currency);
  const fraction = match[2] ?? "";
  if (fraction.length > Math.log10(factor)) return undefined;
  return Number(match[1]) * factor + Number(fraction.padEnd(Math.log10(factor), "0"));
}

/** the same price for a field: 399.5 for 39950 */
export function writeMoney(amount: number, currency: string): string {
  return String(amount / minorFactor(currency));
}
