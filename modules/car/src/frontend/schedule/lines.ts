import type { ScheduleView } from "../../shared/contract.ts";

/** a line of the schedule as it is typed: everything is text until saved */
export interface LineDraft {
  key: string;
  title: string;
  km: string;
  months: string;
  words: string;
  note: string;
}

export const emptyLine = (): LineDraft => ({
  key: crypto.randomUUID(),
  title: "",
  km: "",
  months: "",
  words: "",
  note: "",
});

export const draftOf = (line: ScheduleView): LineDraft => ({
  key: crypto.randomUUID(),
  title: line.title,
  km: line.intervalKm === null ? "" : String(line.intervalKm),
  months: line.intervalMonths === null ? "" : String(line.intervalMonths),
  words: line.matchWords.join(", "),
  note: line.note ?? "",
});

export function lineOf({ title, km, months, words, note }: LineDraft) {
  const matchWords = words
    .split(",")
    .map((word) => word.trim())
    .filter(Boolean);
  return {
    title,
    ...(km && { intervalKm: Number(km) }),
    ...(months && { intervalMonths: Number(months) }),
    ...(matchWords.length > 0 && { matchWords }),
    ...(note && { note }),
  };
}
