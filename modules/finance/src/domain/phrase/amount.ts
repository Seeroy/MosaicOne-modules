import type { Currency } from "../../shared/currencies.ts";

export interface Sum {
  /** as written, with a point: `1250.5` */
  decimal: string;
  currency: Currency | null;
  sign: "+" | "-" | null;
  /** where it stood in the text */
  from: number;
  to: number;
}

const CURRENCY_WORDS: ReadonlyArray<readonly [Currency, string]> = [
  ["RUB", "₽|руб(?:л(?:ь|я|ей)|\\.)?|р\\.?|rub"],
  ["USD", "\\$|usd|долл(?:ар(?:а|ов)?|\\.)?|бакс(?:а|ов)?"],
  ["EUR", "€|eur|евро"],
  ["GBP", "£|gbp|фунт(?:а|ов)?"],
  ["CNY", "cny|юан(?:ь|я|ей)"],
  ["KZT", "₸|kzt|тенге"],
  ["BYN", "byn"],
  ["GEL", "₾|gel|лари"],
  ["AMD", "֏|amd|драм(?:а|ов)?"],
  ["TRY", "₺|лир(?:а|ы)?"],
  ["AED", "aed|дирхам(?:а|ов)?"],
  ["THB", "฿|thb|бат(?:а|ов)?"],
];

const CURRENCY = CURRENCY_WORDS.map(([, words]) => words).join("|");

const SUM = new RegExp(
  [
    "(?<![\\p{L}\\p{N}.,+−-])",
    "(?<sign>[+−-])?",
    "(?:(?<before>[$€£])\\s?)?",
    "(?<whole>\\d{1,3}(?:[ \\u00a0]\\d{3})+|\\d+)",
    "(?:[.,](?<fraction>\\d{1,2}))?",
    "(?![\\p{N}%]|[.,:]\\d)",
    "(?:\\s?(?<times>тысяч[аи]?|тыс\\.?|млн\\.?)|(?<short>[кk])(?![\\p{L}]))?",
    `(?:\\s?(?<after>${CURRENCY}))?`,
    "(?![\\p{L}\\p{N}])",
  ].join(""),
  "giu",
);

// a number before one of these counts things, it is not a price
const UNIT =
  /^\s*(шт|штук[аи]?|литр(а|ов)?|л|гр|г|кг|мл|мин(ут)?|час(а|ов)?|ч|км|дн(я|ей)|раза?|pcs|kg|km)(?![\p{L}])/iu;

const currencyOf = (word: string | undefined): Currency | null => {
  if (!word) return null;
  const found = CURRENCY_WORDS.find(([, words]) => new RegExp(`^(?:${words})$`, "iu").test(word));
  return found?.[0] ?? null;
};

/** `1.5` thousand is `1500`, moved by the point rather than multiplied */
function scaled(whole: string, fraction: string, zeros: number): string {
  const digits = `${whole}${fraction.padEnd(zeros, "0")}`;
  const point = whole.length + zeros;
  const rest = digits.slice(point);
  return rest === "" ? digits.slice(0, point) : `${digits.slice(0, point)}.${rest}`;
}

function sumOf(found: RegExpExecArray): Sum & { marked: boolean } {
  const { sign, before, whole = "", fraction = "", times, short, after } = found.groups ?? {};
  const zeros = times?.toLowerCase().startsWith("млн") ? 6 : times || short ? 3 : 0;
  const currency = currencyOf(before) ?? currencyOf(after);
  return {
    decimal: scaled(whole.replace(/\s/g, ""), fraction, zeros),
    currency,
    sign: sign === undefined ? null : sign === "+" ? "+" : "-",
    from: found.index,
    to: found.index + found[0].length,
    marked: currency !== null || zeros > 0 || sign !== undefined,
  };
}

/** the one sum of a short phrase; null when there is none or it is not clear which is the price */
export function sumIn(text: string): Sum | null {
  const found = [...text.matchAll(SUM)]
    .filter((match) => !UNIT.test(text.slice(match.index + match[0].length)))
    .map(sumOf);
  const marked = found.filter((item) => item.marked);
  const [only, second] = marked.length > 0 ? marked : found;
  if (!only || second || !/[1-9]/.test(only.decimal)) return null;
  return only;
}
