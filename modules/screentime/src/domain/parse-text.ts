import { isDay, shiftDay } from "../shared/days.ts";
import { parseDuration } from "../shared/duration.ts";
import type { Device } from "../shared/kinds.ts";
import { MAX_NAME, MINUTES_IN_DAY } from "../shared/limits.ts";
import { nameKey } from "../shared/names.ts";

const DEVICE_WORDS: Readonly<Record<string, Device>> = {
  mac: "mac",
  мак: "mac",
  макбук: "mac",
  iphone: "iphone",
  ipad: "iphone",
  айфон: "iphone",
  android: "android",
  андроид: "android",
  телефон: "android",
  phone: "android",
};

const DAY_WORDS: Readonly<Record<string, number>> = {
  сегодня: 0,
  today: 0,
  вчера: -1,
  yesterday: -1,
  позавчера: -2,
};

const TOTAL_WORDS = new Set(["всего", "итого", "total"]);

export interface Parsed {
  date: string;
  device: Device | null;
  totalMinutes: number | null;
  items: Array<{ name: string; minutes: number }>;
  /** pieces no name and duration could be told from */
  unread: string[];
}

const usable = (minutes: number | null): minutes is number =>
  minutes !== null && minutes >= 1 && minutes <= MINUTES_IN_DAY;

/** `youtube 1:20` and `youtube - 1h 20m`: the longest tail that reads as a duration is one */
function pairOf(piece: string): { name: string; minutes: number } | null {
  const words = piece.split(/\s+/);
  for (let at = 1; at < words.length; at += 1) {
    const minutes = parseDuration(words.slice(at).join(" "));
    if (!usable(minutes)) continue;
    const name = words
      .slice(0, at)
      .join(" ")
      .replace(/[\s:—–-]+$/, "")
      .slice(0, MAX_NAME);
    if (name !== "") return { name, minutes };
  }
  return null;
}

/** takes the day and the device named at the start of a line off it */
function takeLead(
  text: string,
  today: string,
): { rest: string; date: string; device: Device | null } {
  const words = text.trim().split(/\s+/);
  let date = today;
  let device: Device | null = null;
  while (words.length > 0) {
    const word = (words[0] ?? "").toLowerCase().replace(/[:,]+$/, "");
    const back = DAY_WORDS[word];
    const named = DEVICE_WORDS[word];
    if (back !== undefined) date = shiftDay(today, back);
    else if (isDay(word)) date = word;
    else if (named !== undefined) device = named;
    else break;
    words.shift();
  }
  return { rest: words.join(" "), date, device };
}

/** screen time typed in one line, read without a model: `yesterday mac: youtube 1h 20m, total 5h` */
export function parseUsage(text: string, today: string): Parsed {
  const { rest, date, device } = takeLead(text, today);
  const parsed: Parsed = { date, device, totalMinutes: null, items: [], unread: [] };
  // a comma between two digits is a decimal one
  for (const raw of rest.split(/[;\n]|(?<!\d),|,(?!\d)/)) {
    const piece = raw.trim();
    if (piece === "") continue;
    const found = pairOf(piece);
    if (!found) parsed.unread.push(piece);
    else if (TOTAL_WORDS.has(nameKey(found.name))) parsed.totalMinutes = found.minutes;
    else parsed.items.push(found);
  }
  return parsed;
}
