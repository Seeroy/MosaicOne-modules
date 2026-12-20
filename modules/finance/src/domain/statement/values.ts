import type { Currency } from "../../shared/currencies.ts";
import { exponentOf, isCurrency } from "../../shared/currencies.ts";
import { isDay, isTime } from "../../shared/days.ts";
import { divideRounded, minorOfDecimal } from "../../shared/money.ts";
import { plain } from "../text.ts";
import type { Cell } from "./table.ts";

export interface When {
  date: string;
  time: string | null;
}

const DOTTED = /^(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})(?:[ ,T]+(\d{1,2}:\d{2}))?/;
const ISO = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}:\d{2}))?/;
// days since 1899-12-30 for the years 1982 to 2064, what a spreadsheet stores as a date
const FIRST_SERIAL = 30_000;
const LAST_SERIAL = 60_000;
const SERIAL = /^(\d{5})(?:\.(\d+))?$/;

const pad = (value: string | number): string => String(value).padStart(2, "0");

function whenOf(year: string, month: string, day: string, time: string | undefined): When | null {
  const date = `${year}-${pad(month)}-${pad(day)}`;
  const clock = time ? time.padStart(5, "0") : null;
  if (!isDay(date)) return null;
  return { date, time: clock !== null && isTime(clock) && clock !== "00:00" ? clock : null };
}

function serialOf(text: string): When | null {
  const found = SERIAL.exec(text);
  const days = Number(found?.[1]);
  if (!found || days < FIRST_SERIAL || days > LAST_SERIAL) return null;
  const fraction = found[2]?.slice(0, 9) ?? "";
  const minutes = fraction
    ? Number(divideRounded(BigInt(fraction) * 1440n, 10n ** BigInt(fraction.length)))
    : 0;
  const date = new Date(Date.UTC(1899, 11, 30 + days));
  const time =
    minutes > 0 && minutes < 1440 ? `${pad(Math.trunc(minutes / 60))}:${pad(minutes % 60)}` : null;
  return { date: date.toISOString().slice(0, 10), time };
}

export function readWhen(cell: Cell | undefined): When | null {
  const text = cell?.text.trim() ?? "";
  if (cell?.numeric) return serialOf(text);
  const dotted = DOTTED.exec(text);
  if (dotted) {
    const [, day = "", month = "", year = "", time] = dotted;
    return whenOf(year.length === 2 ? `20${year}` : year, month, day, time);
  }
  const iso = ISO.exec(text);
  if (!iso) return null;
  const [, year = "", month = "", day = "", time] = iso;
  return whenOf(year, month, day, time);
}

const MACHINE = /^(-?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/;

/** a number as a spreadsheet writes it, such as `-100.49999999999999`, to the nearest minor unit */
export function minorOfMachine(text: string, currency: Currency): number | null {
  const found = MACHINE.exec(text);
  if (!found) return null;
  const [, sign, whole = "", fraction = "", power = "0"] = found;
  const shift = Number(power) - fraction.length + exponentOf(currency);
  if (Math.abs(shift) > 40) return shift < 0 ? 0 : null;
  const digits = BigInt(`${whole}${fraction}`);
  const minor =
    shift >= 0 ? digits * 10n ** BigInt(shift) : divideRounded(digits, 10n ** BigInt(-shift));
  const value = Number(sign === "-" ? -minor : minor);
  return Number.isSafeInteger(value) ? value : null;
}

export interface SumRead {
  /** signed minor units */
  minor: number;
  /** a `+` or a `-` stood before the sum */
  signed: boolean;
}

/** a sum as a bank writes it: `-1 234,50`, `1,234.50`, `+300 ₽` */
export function readSum(cell: Cell | undefined, currency: Currency): SumRead | null {
  const raw = cell?.text.trim() ?? "";
  if (raw === "") return null;
  if (cell?.numeric) {
    const minor = minorOfMachine(raw, currency);
    return minor === null ? null : { minor, signed: raw.startsWith("-") };
  }
  const compact = raw
    .replace(/[\s']/g, "")
    .replace(/[−–]/g, "-")
    .replace(/(?:₽|руб\.?|р\.|\$|€|[A-Z]{3})$/i, "");
  const sign = /^[+-]/.exec(compact)?.[0] ?? "";
  const body = compact.slice(sign.length);
  // the last mark is the point, unless three digits follow it: no sum of money has those
  const point = /[.,](\d{1,2})$/.exec(body);
  const whole = (point ? body.slice(0, point.index) : body).replace(/[.,](?=\d{3}(\D|$))/g, "");
  const minor = minorOfDecimal(`${whole}${point ? `.${point[1]}` : ""}`, currency);
  if (minor === null || !/^\d+$/.test(whole)) return null;
  return { minor: sign === "-" ? -minor : minor, signed: sign !== "" };
}

const NAMED: Readonly<Record<string, Currency>> = {
  "₽": "RUB",
  rur: "RUB",
  руб: "RUB",
  "руб.": "RUB",
  рубли: "RUB",
  810: "RUB",
  643: "RUB",
  $: "USD",
  840: "USD",
  "€": "EUR",
  978: "EUR",
};

/** the currency a cell names; null when it names none the package knows */
export function readCurrency(text: string): Currency | null {
  const word = plain(text);
  const code = word.toUpperCase();
  return isCurrency(code) ? code : (NAMED[word] ?? null);
}
