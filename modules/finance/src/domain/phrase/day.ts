import { isDay, shiftDay } from "../../shared/days.ts";

const RELATIVE: ReadonlyArray<readonly [RegExp, number]> = [
  [/(?<![\p{L}])(позавчера|day before yesterday)(?![\p{L}])/iu, -2],
  [/(?<![\p{L}])(вчера|yesterday)(?![\p{L}])/iu, -1],
  [/(?<![\p{L}])(сегодня|today)(?![\p{L}])/iu, 0],
];

const MONTHS = [
  ["января", "january"],
  ["февраля", "february"],
  ["марта", "march"],
  ["апреля", "april"],
  ["мая", "may"],
  ["июня", "june"],
  ["июля", "july"],
  ["августа", "august"],
  ["сентября", "september"],
  ["октября", "october"],
  ["ноября", "november"],
  ["декабря", "december"],
];

const NUMERIC = /(?<![\p{N}.])(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})(?![\p{N}.])/u;
const NAMED = new RegExp(
  `(?<![\\p{N}])(\\d{1,2})\\s+(${MONTHS.flat().join("|")})(?:\\s+(20\\d{2}))?(?![\\p{L}])`,
  "iu",
);

const pad = (value: string | number): string => String(value).padStart(2, "0");

export interface DayFound {
  date: string;
  /** the text without the words of the day */
  rest: string;
}

const without = (text: string, found: RegExpExecArray): string =>
  `${text.slice(0, found.index)} ${text.slice(found.index + found[0].length)}`;

/** the day a phrase names, today when it names none; a day without a year is the latest one past */
export function dayIn(text: string, today: string): DayFound {
  for (const [pattern, shift] of RELATIVE) {
    const found = pattern.exec(text);
    if (found) return { date: shiftDay(today, shift), rest: without(text, found) };
  }
  const numeric = NUMERIC.exec(text);
  if (numeric) {
    const [, day = "", month = "", year = ""] = numeric;
    const date = `${year.length === 2 ? `20${year}` : year}-${pad(month)}-${pad(day)}`;
    if (isDay(date)) return { date, rest: without(text, numeric) };
  }
  const named = NAMED.exec(text);
  if (named) {
    const [, day = "", word = "", year] = named;
    const month = MONTHS.findIndex((names) => names.includes(word.toLowerCase())) + 1;
    const dated = (of: number): string => `${of}-${pad(month)}-${pad(day)}`;
    const current = Number(today.slice(0, 4));
    const date = year
      ? dated(Number(year))
      : dated(current) > today
        ? dated(current - 1)
        : dated(current);
    if (isDay(date)) return { date, rest: without(text, named) };
  }
  return { date: today, rest: text };
}
