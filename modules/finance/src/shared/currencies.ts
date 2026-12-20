// the currencies the Bank of Russia gives a daily rate for that people keep accounts in
export const CURRENCIES = [
  "RUB",
  "USD",
  "EUR",
  "CNY",
  "GBP",
  "CHF",
  "JPY",
  "TRY",
  "AED",
  "KZT",
  "BYN",
  "GEL",
  "AMD",
  "AZN",
  "KGS",
  "UZS",
  "TJS",
  "THB",
  "VND",
  "KRW",
  "HKD",
  "SGD",
  "INR",
  "RSD",
  "PLN",
  "CZK",
  "SEK",
  "NOK",
  "DKK",
  "HUF",
  "CAD",
  "AUD",
  "EGP",
] as const;

export type Currency = (typeof CURRENCIES)[number];

export const isCurrency = (value: string): value is Currency =>
  CURRENCIES.some((code) => code === value);

const WHOLE: ReadonlySet<Currency> = new Set(["JPY", "KRW", "VND"]);

/** how many digits of a currency stand after the point */
export const exponentOf = (currency: Currency): number => (WHOLE.has(currency) ? 0 : 2);

const SYMBOLS: Partial<Record<Currency, string>> = {
  RUB: "₽",
  USD: "$",
  EUR: "€",
  CNY: "¥",
  GBP: "£",
  JPY: "¥",
  TRY: "₺",
  KZT: "₸",
  GEL: "₾",
  AMD: "֏",
  AZN: "₼",
  THB: "฿",
  VND: "₫",
  KRW: "₩",
  INR: "₹",
  PLN: "zł",
  BYN: "Br",
};

export const symbolOf = (currency: Currency): string => SYMBOLS[currency] ?? currency;
