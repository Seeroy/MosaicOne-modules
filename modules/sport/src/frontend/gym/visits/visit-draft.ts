import type { ReadWords, VisitView } from "../../../shared/gym/contract.ts";
import { isTime } from "../../../shared/days.ts";
import type { SaveVisitInput } from "../../../shared/gym/input.ts";

export const WORKOUT_MODES = ["none", "journal", "words"] as const;
export type WorkoutMode = (typeof WORKOUT_MODES)[number];

export interface VisitDraft {
  date: string;
  time: string;
  note: string;
  mode: WorkoutMode;
  /** picked from the journal */
  picked: string | null;
  words: string;
  read: ReadWords | null;
  unlinked: boolean;
  second: boolean;
}

export const draftOf = (visit: VisitView | undefined, today: string): VisitDraft => ({
  date: visit?.date ?? today,
  time: visit?.time ?? "",
  note: visit?.note ?? "",
  mode: "none",
  picked: null,
  words: "",
  read: null,
  unlinked: false,
  second: false,
});

/** the workout the draft adds, whichever way it was told */
export const addsWorkout = (draft: VisitDraft): boolean =>
  (draft.mode === "journal" && draft.picked !== null) ||
  (draft.mode === "words" && draft.read !== null);

export type DayClash = "none" | "joins" | "second";

/** what happens on a day that already has visits: a workout joins one without it */
export function clashOf(
  draft: VisitDraft,
  visit: VisitView | undefined,
  there: readonly VisitView[],
): DayClash {
  if (visit?.date === draft.date) return "none";
  const [latest] = there;
  if (!latest) return "none";
  const joins = !visit && addsWorkout(draft) && latest.workoutId === null;
  return joins && !draft.second ? "joins" : "second";
}

export type VisitProblem = "time" | "unread" | "pick" | "second";

export function problemOf(draft: VisitDraft, clash: DayClash): VisitProblem | null {
  if (draft.time !== "" && !isTime(draft.time)) return "time";
  if (draft.mode === "words" && draft.words.trim() !== "" && !draft.read) return "unread";
  if (draft.mode === "journal" && draft.picked === null) return "pick";
  return clash === "second" && !draft.second ? "second" : null;
}

const workoutOf = (draft: VisitDraft): Pick<SaveVisitInput, "workout" | "workoutId"> => {
  if (draft.mode === "words" && draft.read) return { workout: draft.read.workout };
  if (draft.mode === "journal" && draft.picked) return { workoutId: draft.picked };
  return draft.unlinked ? { workoutId: null } : {};
};

/** a new visit takes what was filled, a saved one only what changed */
export function inputOf(
  base: VisitDraft,
  draft: VisitDraft,
  visit: VisitView | undefined,
): SaveVisitInput {
  const note = draft.note.trim();
  const rest = { ...workoutOf(draft), ...(draft.second && { second: true }) };
  if (!visit) {
    return {
      date: draft.date,
      ...(draft.time && { time: draft.time }),
      ...(note && { note }),
      ...rest,
    };
  }
  return {
    id: visit.id,
    ...(draft.date !== base.date && { date: draft.date }),
    ...(draft.time !== base.time && { time: draft.time || null }),
    ...(note !== base.note && { note }),
    ...rest,
  };
}

export const isChanged = (base: VisitDraft, draft: VisitDraft): boolean =>
  draft.date !== base.date ||
  draft.time !== base.time ||
  draft.note !== base.note ||
  draft.unlinked ||
  addsWorkout(draft) ||
  draft.words.trim() !== "";
