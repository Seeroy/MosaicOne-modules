import { type Currency, exponentOf, symbolOf } from "./currencies.ts";
import { MAX_MINOR } from "./limits.ts";

// sums are whole minor units, read from text and written as text, so nothing is lost to fractions

const DECIMAL = /^([+-])?(\d+)(?:\.(\d+))?$/;

/** `1250.5` of a currency of two digits is `125050`; null when it is no such number or has more digits */
export function minorOfDecimal(text: string, currency: Currency): number | null {
  const found = DECIMAL.exec(text);
  if (!found) return null;
  const [, sign, whole = "", fraction = ""] = found;
  const digits = exponentOf(currency);
  if (fraction.replace(/0+$/, "").length > digits) return null;
  const minor = Number(`${whole}${fraction.slice(0, digits).padEnd(digits, "0")}`);
  if (!Number.isSafeInteger(minor) || minor > MAX_MINOR) return null;
  return sign === "-" && minor !== 0 ? -minor : minor;
}

/** the minor units of a number a tool was given, read from how it is written */
export const minorOfAmount = (amount: number, currency: Currency): number | null =>
  minorOfDecimal(String(amount), currency);

/** `-125050` as `-1250.50` */
export function decimalOfMinor(minor: number, currency: Currency): string {
  const digits = exponentOf(currency);
  const text = String(Math.abs(minor)).padStart(digits + 1, "0");
  const whole = text.slice(0, text.length - digits);
  const fraction = digits === 0 ? "" : `.${text.slice(-digits)}`;
  return `${minor < 0 ? "-" : ""}${whole}${fraction}`;
}

/** the number a tool takes, written back the same way it will be read */
export const amountOfMinor = (minor: number, currency: Currency): number =>
  Number(decimalOfMinor(minor, currency));

/** what the owner types: `1 234,50`, `1234.5`; null for anything else */
export function minorOfTyped(text: string, currency: Currency): number | null {
  const compact = text.replace(/\s/g, "").replace("−", "-");
  return minorOfDecimal(compact.replace(",", "."), currency);
}

export interface MoneyLook {
  /** `+` before what is not negative */
  signed?: boolean;
  /** without the sign of the currency */
  bare?: boolean;
}

const grouped = (whole: string, locale: string): string =>
  new Intl.NumberFormat(locale).format(BigInt(whole));

/** `1 250,50 ₽`; the digits after the point are left out when they are all zero */
export function formatMoney(
  minor: number,
  currency: Currency,
  locale: string,
  look: MoneyLook = {},
): string {
  const [whole = "0", fraction = ""] = decimalOfMinor(Math.abs(minor), currency).split(".");
  const point = locale.startsWith("ru") ? "," : ".";
  const digits = /[1-9]/.test(fraction) ? `${point}${fraction}` : "";
  const sign = minor < 0 ? "−" : look.signed ? "+" : "";
  const symbol = look.bare ? "" : `\u00a0${symbolOf(currency)}`;
  return `${sign}${grouped(whole, locale)}${digits}${symbol}`;
}

/** `numerator / denominator` to the nearest whole, halves away from zero */
export function divideRounded(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < 0n !== denominator < 0n;
  const top = numerator < 0n ? -numerator : numerator;
  const bottom = denominator < 0n ? -denominator : denominator;
  const quotient = (top * 2n + bottom) / (bottom * 2n);
  return negative ? -quotient : quotient;
}

/** whole percent of `part` in `whole`, rounded down so that 100 means the whole is reached */
export const percentOf = (part: number, whole: number): number =>
  whole <= 0 ? 0 : Number((BigInt(part) * 100n) / BigInt(whole));
