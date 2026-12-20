import { TIME } from "../shared/clock.ts";
import { shiftDay } from "../shared/days.ts";
import type { SaidItem } from "../shared/input.ts";
import type { MealKind } from "../shared/kinds.ts";
import { MAX_GRAMS, MAX_ITEMS, MAX_NAME } from "../shared/limits.ts";

export interface Phrase {
  /** null when the words name no day */
  date: string | null;
  kind: MealKind | null;
  time: string | null;
  items: SaidItem[];
  /** parts that name no food */
  unread: string[];
}

// `\b` knows only latin letters, so the ends of words are written out
const END = "(?![a-zа-яё])";
const START = "(?<![a-zа-яё])";
const NUMBER = "(\\d+(?:[.,]\\d+)?)";

const word = (pattern: string): RegExp => new RegExp(`${START}(?:${pattern})${END}`, "i");

const KINDS: ReadonlyArray<readonly [MealKind, RegExp]> = [
  ["breakfast", word("(?:на\\s+)?завтрак(?:ал[а]?)?|позавтракал[а]?|breakfast")],
  ["lunch", word("(?:на\\s+)?обед(?:ал[а]?)?|пообедал[а]?|lunch")],
  ["dinner", word("(?:на\\s+)?ужин(?:ал[а]?)?|поужинал[а]?|dinner")],
  ["snack", word("(?:на\\s+)?перекус(?:ил[а]?)?|snack")],
];

const YESTERDAY = word("вчера|yesterday");
const TODAY = word("сегодня|today");
const AT = new RegExp(`${START}(?:в|at)\\s+(\\d{1,2})[:.](\\d{2})${END}`, "i");
const LEAD = new RegExp(
  `^(?:я\\s+)?(?:съел[а]?|поел[а]?|выпил[а]?|ел[а]?|i\\s+(?:ate|had|drank))${END}`,
  "i",
);
// a decimal comma stays inside its number
const SPLIT = new RegExp(`(?<!\\d),|,(?!\\d)|[;+\\n]|${START}(?:и|and)${END}`, "i");

const KCAL = new RegExp(`${NUMBER}\\s*(?:ккал|калори[а-я]*|kcal|cal)${END}`, "i");
const WEIGHT = new RegExp(
  `${NUMBER}\\s*(кг|килограмм[а-я]*|kg|мл|ml|литр[а-я]*|л|l|грамм[а-я]*|гр|г|g)\\.?${END}`,
  "i",
);
const PIECES = new RegExp(`${NUMBER}\\s*(?:штук[а-я]*|шт\\.?|pcs?|x|х)${END}`, "i");
const MEASURES: ReadonlyArray<readonly [RegExp, number]> = [
  [word("стакан[а-я]*|glass(?:\\s+of)?"), 250],
  [word("кружк[а-я]*|mug(?:\\s+of)?"), 300],
  [word("чашк[а-я]*|cup(?:\\s+of)?"), 200],
  [word("столов[а-я]+\\s+ложк[а-я]*|tablespoons?(?:\\s+of)?"), 15],
  [word("чайн[а-я]+\\s+ложк[а-я]*|teaspoons?(?:\\s+of)?"), 5],
];
const COUNT_WORDS: ReadonlyArray<readonly [RegExp, number]> = [
  [word("пол|половин[а-я]*|half(?:\\s+an?)?"), 0.5],
  [word("один|одно|одна|одну|one"), 1],
  [word("два|две|пара|пару|two"), 2],
  [word("три|three"), 3],
];
/** a bare number up to this is a count of pieces, above it a weight */
const MOST_PIECES = 12;

const numberOf = (text: string): number => Number(text.replace(",", "."));

const scaleOf = (unit: string): number => (/^(?:кг|кило|kg|литр|л$|l$)/i.test(unit) ? 1000 : 1);

const clean = (text: string): string =>
  text
    .replace(/[«»"()]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s:.\-–—]+|[\s:.\-–—]+$/g, "")
    .trim();

function itemOf(piece: string): SaidItem | null {
  let rest = piece;
  const item: { grams?: number; count?: number; kcal?: number } = {};
  const taken = (pattern: RegExp): RegExpExecArray | null => {
    const found = pattern.exec(rest);
    if (found) rest = `${rest.slice(0, found.index)} ${rest.slice(found.index + found[0].length)}`;
    return found;
  };
  const kcal = taken(KCAL);
  if (kcal) item.kcal = numberOf(kcal[1] ?? "");
  const weight = taken(WEIGHT);
  if (weight) item.grams = numberOf(weight[1] ?? "") * scaleOf(weight[2] ?? "");
  const pieces = taken(PIECES);
  if (pieces) item.count = numberOf(pieces[1] ?? "");
  for (const [pattern, grams] of MEASURES) {
    if (item.grams !== undefined || !pattern.test(rest)) continue;
    const times = taken(new RegExp(`^\\s*${NUMBER}(?=\\s)`));
    taken(pattern);
    item.grams = grams * (times ? numberOf(times[1] ?? "") : 1);
  }
  if (item.count === undefined) {
    for (const [pattern, count] of COUNT_WORDS) {
      if (taken(pattern)) {
        item.count = count;
        break;
      }
    }
  }
  // a number at either end of what is left, a percent of fat is part of the name
  const bare =
    taken(new RegExp(`^\\s*${NUMBER}(?=\\s+\\S)`)) ?? taken(new RegExp(`(?<=\\s)${NUMBER}\\s*$`));
  if (bare) {
    const value = numberOf(bare[1] ?? "");
    if (item.grams === undefined && item.count === undefined) {
      if (value > MOST_PIECES) item.grams = value;
      else item.count = value;
    } else if (item.grams !== undefined && item.count === undefined && value <= MOST_PIECES) {
      item.grams *= value;
    }
  }
  // "два стакана" or "2 шт 150 г": the weight is of one
  if (item.grams !== undefined && item.count !== undefined) {
    item.grams *= item.count;
    delete item.count;
  }
  const name = clean(rest).slice(0, MAX_NAME);
  if (!/[a-zа-яё]/i.test(name)) return null;
  if (item.grams !== undefined && (item.grams <= 0 || item.grams > MAX_GRAMS)) return null;
  if (item.count !== undefined && (item.count <= 0 || item.count > 100)) return null;
  return { name, ...item };
}

/** what a line like "обед: гречка 150 г и 2 яйца" says, read without a model */
export function parsePhrase(text: string, today: string): Phrase {
  let rest = text.trim();
  const cut = (pattern: RegExp): RegExpExecArray | null => {
    const found = pattern.exec(rest);
    if (found) rest = `${rest.slice(0, found.index)} ${rest.slice(found.index + found[0].length)}`;
    return found;
  };
  const date = cut(YESTERDAY) ? shiftDay(today, -1) : cut(TODAY) ? today : null;
  const at = cut(AT);
  const said = at ? `${at[1]?.padStart(2, "0")}:${at[2]}` : null;
  const kind = KINDS.find(([, pattern]) => cut(pattern))?.[0] ?? null;
  rest = clean(rest).replace(LEAD, "");
  const items: SaidItem[] = [];
  const unread: string[] = [];
  for (const piece of rest.split(SPLIT).map(clean).filter(Boolean)) {
    const item = itemOf(piece);
    if (item && items.length < MAX_ITEMS) items.push(item);
    else unread.push(piece);
  }
  return { date, kind, time: said !== null && TIME.test(said) ? said : null, items, unread };
}
