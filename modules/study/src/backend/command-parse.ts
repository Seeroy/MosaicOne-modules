import { addDays, isRealDay } from "@mosaic/sdk";
import type { DueMode, LessonKind } from "../shared/states.ts";

export interface Phrase {
  subject: string;
  text: string;
  due: DueMode;
  date?: string;
  lessonKind?: LessonKind;
}

type Ending = Pick<Phrase, "due" | "date" | "lessonKind">;

/** the nearest such day from today on, so "до 12.01" said in December is next January */
function dayOf(day: string, month: string, today: string): string | null {
  const year = Number(today.slice(0, 4));
  const written = `-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  const date = `${year}${written}` < today ? `${year + 1}${written}` : `${year}${written}`;
  return isRealDay(date) ? date : null;
}

const ENDINGS: ReadonlyArray<
  readonly [RegExp, (match: RegExpExecArray, today: string) => Ending | null]
> = [
  [
    /[,;]?\s+(?:до|к|by|due)\s+(\d{1,2})\.(\d{1,2})$/i,
    (match, today) => {
      const date = dayOf(match[1] ?? "", match[2] ?? "", today);
      return date === null ? null : { due: "date", date };
    },
  ],
  [
    /[,;]?\s+(?:на\s+завтра|к\s+завтра|до\s+завтра|by\s+tomorrow)$/i,
    (_, today) => ({ due: "date", date: addDays(today, 1) }),
  ],
  [/[,;]?\s+(?:без\s+срока|no\s+date)$/i, () => ({ due: "none" })],
  [
    /[,;]?\s+(?:к\s+лабе|к\s+лабораторной|for\s+the\s+lab)$/i,
    () => ({ due: "next_lesson", lessonKind: "lab" }),
  ],
  [
    /[,;]?\s+(?:к\s+лекции|for\s+the\s+lecture)$/i,
    () => ({ due: "next_lesson", lessonKind: "lecture" }),
  ],
  [
    /[,;]?\s+(?:к\s+(?:следующей\s+)?паре|к\s+практике|for\s+the\s+next\s+class)$/i,
    (match) => ({
      due: "next_lesson",
      ...(/практике/i.test(match[0]) && { lessonKind: "practice" }),
    }),
  ],
];

/** "Физика: задачи 4-7 до 12.12", read without a model; null when it has no subject or no task */
export function parsePhrase(args: string, today: string): Phrase | null {
  const colon = args.indexOf(":");
  if (colon <= 0) return null;
  const subject = args.slice(0, colon).trim();
  let text = args.slice(colon + 1).trim();
  let ending: Ending = { due: "next_lesson" };
  for (const [pattern, read] of ENDINGS) {
    const match = pattern.exec(text);
    const found = match && read(match, today);
    if (!match || !found) continue;
    ending = found;
    text = text.slice(0, match.index).trim();
    break;
  }
  return subject === "" || text === "" ? null : { subject, text, ...ending };
}
