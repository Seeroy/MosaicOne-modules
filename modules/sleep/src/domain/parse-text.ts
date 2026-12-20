import { clockOf } from "../shared/clock.ts";
import { isDay, shiftDay } from "../shared/days.ts";
import { parseDuration } from "../shared/duration.ts";
import type { NightFields } from "../shared/input.ts";

export interface Parsed {
  fields: NightFields;
  /** pieces nothing could be made of */
  unread: string[];
}

const TIMES = /(\d{1,2}[:.]\d{2})\s*(?:-|–|—|\s)\s*(\d{1,2}[:.]\d{2})/;
const BED = /(?:лёг|лег|легла|отбой|bed)\s*(?:в|at)?\s*(\d{1,2}[:.]\d{2})/i;
const WAKE =
  /(?:встал|встала|проснулся|проснулась|подъём|подъем|up|woke)\s*(?:в|at)?\s*(\d{1,2}[:.]\d{2})/i;
const RATING =
  /(?:оценка|самочувствие|feeling|rating)\s*([1-5])(?:\s*(?:\/|из|of)\s*5)?|\b([1-5])\s*\/\s*5\b/i;
const YESTERDAY = /(?:^|\s)(вчера|yesterday)(?=\s|$|,)/i;
const TODAY = /(?:^|\s)(сегодня|today)(?=\s|$|,)/i;
const DATE = /\b\d{4}-\d{2}-\d{2}\b/;
const FILLER = /^(?:сон|спал|спала|sleep|slept|и|and|в|at)$/i;

/** `23:30-7:15 4/5`, `лег в 1:00 встал в 8:00`, `7ч 20м вчера`: read without a model */
export function parseNight(text: string, today: string): Parsed {
  let rest = text.trim();
  const take = (pattern: RegExp): RegExpExecArray | null => {
    const found = pattern.exec(rest);
    if (found) rest = `${rest.slice(0, found.index)},${rest.slice(found.index + found[0].length)}`;
    return found;
  };
  const fields: NightFields = { date: today };
  const date = take(DATE)?.[0];
  if (date !== undefined && isDay(date)) fields.date = date;
  else if (date !== undefined) rest += `,${date}`;
  else if (take(YESTERDAY)) fields.date = shiftDay(today, -1);
  take(TODAY);

  const rating = take(RATING);
  if (rating) fields.feeling = Number(rating[1] ?? rating[2]);

  const bad: string[] = [];
  const read = (value: string | undefined): string | undefined => {
    if (value === undefined) return undefined;
    const time = clockOf(value);
    if (time === null) bad.push(value);
    return time ?? undefined;
  };
  const bed = read(take(BED)?.[1]);
  const wake = read(take(WAKE)?.[1]);
  const pair = bed === undefined && wake === undefined ? take(TIMES) : null;
  const from = bed ?? read(pair?.[1]);
  const until = wake ?? read(pair?.[2]);
  if (from !== undefined) fields.bedTime = from;
  if (until !== undefined) fields.wakeTime = until;

  for (const piece of rest.split(/[,;\n]+/)) {
    const words = piece
      .trim()
      .split(/\s+/)
      .filter((word) => word !== "" && !FILLER.test(word))
      .join(" ");
    if (words === "") continue;
    const length = /[a-zа-яё:]/i.test(words) ? parseDuration(words) : null;
    if (length !== null && length >= 10 && fields.asleepMinutes == null) {
      fields.asleepMinutes = length;
    } else {
      bad.push(words);
    }
  }
  return { fields, unread: bad };
}
