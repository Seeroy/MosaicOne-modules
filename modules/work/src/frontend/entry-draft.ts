import type { Entry } from "./work-api.ts";

export interface EntryDraft {
  project: string;
  start: string;
  /** empty while the timer runs */
  end: string;
  tags: string;
  note: string;
}

export type DraftProblem = "noStart" | "noEnd" | "order" | "future" | "tooLong";

const MAX_TAGS = 10;
const DAY_MS = 24 * 60 * 60_000;

export const parseTags = (text: string): string[] =>
  [...new Set(text.split(",").map((tag) => tag.trim().slice(0, 40)))]
    .filter((tag) => tag !== "")
    .slice(0, MAX_TAGS);

const hourBefore = (local: string): string =>
  new Date(Date.parse(`${local}Z`) - 60 * 60_000).toISOString().slice(0, 16);

/** A new entry starts as the last hour, the most common thing to write down after the fact */
export const draftOf = (entry: Entry | undefined, now: string): EntryDraft => ({
  project: entry?.project ?? "",
  start: entry?.start ?? hourBefore(now),
  end: entry ? (entry.end ?? "") : now,
  tags: entry?.tags.join(", ") ?? "",
  note: entry?.note ?? "",
});

/** The same rules the hub applies, said before the button is pressed */
export function problemOf(
  draft: EntryDraft,
  now: string,
  saved: EntryDraft | null,
): DraftProblem | null {
  // a forgotten timer may have left a span the rules refuse, its note can still be changed
  if (saved && draft.start === saved.start && draft.end === saved.end) return null;
  if (draft.start === "") return "noStart";
  if (draft.end === "") {
    if (saved?.end !== "") return "noEnd";
    return draft.start > now ? "future" : null;
  }
  if (draft.start > now || draft.end > now) return "future";
  if (draft.end <= draft.start) return "order";
  return Date.parse(`${draft.end}Z`) - Date.parse(`${draft.start}Z`) > DAY_MS ? "tooLong" : null;
}

export const addInput = (draft: EntryDraft) => ({
  start: draft.start,
  end: draft.end,
  ...(draft.project.trim() !== "" && { project: draft.project.trim() }),
  note: draft.note.trim(),
  tags: parseTags(draft.tags),
});

/** Only what the owner changed, so an untouched time is never checked or moved again */
export function updateInput(entry: Entry, draft: EntryDraft) {
  const before = draftOf(entry, "");
  const project = draft.project.trim();
  return {
    id: entry.id,
    ...(draft.start !== before.start && { start: draft.start }),
    ...(draft.end !== before.end && draft.end !== "" && { end: draft.end }),
    ...(project !== before.project && { project: project === "" ? null : project }),
    ...(draft.note.trim() !== before.note && { note: draft.note.trim() }),
    ...(draft.tags !== before.tags && { tags: parseTags(draft.tags) }),
  };
}

export const isChanged = (left: EntryDraft, right: EntryDraft): boolean =>
  left.project !== right.project ||
  left.start !== right.start ||
  left.end !== right.end ||
  left.tags !== right.tags ||
  left.note !== right.note;
