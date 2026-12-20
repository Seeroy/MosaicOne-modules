import type { Currency } from "../shared/currencies.ts";
import { exponentOf, isCurrency } from "../shared/currencies.ts";
import { divideRounded } from "../shared/money.ts";

/** `value` ten-thousandths of a rouble buy `nominal` units, the way the Bank of Russia gives a rate */
export interface Rate {
  nominal: number;
  value: number;
}

export interface Rates {
  /** the day the bank set them for */
  day: string;
  per: Partial<Record<Currency, Rate>>;
}

const RUBLE: Rate = { nominal: 1, value: 10_000 };

const rateOf = (rates: Rates | null, currency: Currency): Rate | null =>
  currency === "RUB" ? RUBLE : (rates?.per[currency] ?? null);

/** minor units of `from` as minor units of `to`, null while either has no rate */
export function convert(
  minor: number,
  from: Currency,
  to: Currency,
  rates: Rates | null,
): number | null {
  if (from === to) return minor;
  const source = rateOf(rates, from);
  const target = rateOf(rates, to);
  if (!source || !target) return null;
  const numerator =
    BigInt(minor) * BigInt(source.value) * BigInt(target.nominal) * 10n ** BigInt(exponentOf(to));
  const denominator =
    BigInt(source.nominal) * BigInt(target.value) * 10n ** BigInt(exponentOf(from));
  return Number(divideRounded(numerator, denominator));
}

const VALUTE =
  /<CharCode>([A-Z]{3})<\/CharCode>\s*<Nominal>(\d+)<\/Nominal>[\s\S]*?<Value>(\d+)(?:,(\d{1,4}))?<\/Value>/g;

/** the daily sheet of the Bank of Russia; null when it is not one */
export function readRates(xml: string): Rates | null {
  const date = /<ValCurs[^>]*\bDate="(\d{2})\.(\d{2})\.(\d{4})"/.exec(xml);
  if (!date) return null;
  const per: Rates["per"] = {};
  for (const block of xml.split("</Valute>")) {
    for (const [, code = "", nominal = "", whole = "", fraction = ""] of block.matchAll(VALUTE)) {
      const value = Number(`${whole}${fraction.padEnd(4, "0")}`);
      if (isCurrency(code) && value > 0 && Number(nominal) > 0) {
        per[code] = { nominal: Number(nominal), value };
      }
    }
  }
  if (!per.USD) return null;
  return { day: `${date[3]}-${date[2]}-${date[1]}`, per };
}
