import type { MembershipView } from "../../../shared/gym/contract.ts";
import { isDay, shiftDay } from "../../../shared/days.ts";
import type { MembershipInput } from "../../../shared/gym/input.ts";
import { MAX_VISITS } from "../../../shared/gym/limits.ts";
import type { MembershipKind } from "../../../shared/gym/states.ts";

export interface MembershipDraft {
  club: string;
  kind: MembershipKind;
  visits: string;
  usedBefore: string;
  startsOn: string;
  endsOn: string;
  note: string;
}

export const TERMS = [1, 3, 6, 12] as const;

/** the last day of a term of so many months: the day before the same date */
export function endAfter(startsOn: string, months: number): string {
  const [year = 0, month = 1, day = 1] = startsOn.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const days = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, days));
  return shiftDay(target.toISOString().slice(0, 10), -1);
}

export const draftOf = (
  membership: MembershipView | undefined,
  today: string,
): MembershipDraft => ({
  club: membership?.club ?? "",
  kind: membership?.kind ?? "visits",
  visits: String(membership?.visitsTotal ?? 12),
  usedBefore: membership?.usedBefore ? String(membership.usedBefore) : "",
  startsOn: membership?.startsOn ?? today,
  endsOn: membership ? (membership.endsOn ?? "") : endAfter(today, 3),
  note: membership?.note ?? "",
});

export type DraftProblem = "club" | "visits" | "used" | "start" | "end" | "order";

const whole = (text: string, min: number): number | null => {
  const value = Number(text);
  return /^\d+$/.test(text.trim()) && value >= min && value <= MAX_VISITS ? value : null;
};

/** `charged` are the visits the hub already put on the membership */
export function problemOf(draft: MembershipDraft, charged: number): DraftProblem | null {
  if (draft.club.trim() === "") return "club";
  if (!isDay(draft.startsOn)) return "start";
  if (draft.endsOn !== "" && !isDay(draft.endsOn)) return "end";
  if (draft.kind === "unlimited" && draft.endsOn === "") return "end";
  if (draft.endsOn !== "" && draft.endsOn < draft.startsOn) return "order";
  if (draft.kind === "unlimited") return null;
  const total = whole(draft.visits, 1);
  if (total === null) return "visits";
  const used = draft.usedBefore.trim() === "" ? 0 : whole(draft.usedBefore, 0);
  return used === null || used + charged > total ? "used" : null;
}

export const inputOf = (draft: MembershipDraft): MembershipInput => ({
  club: draft.club.trim(),
  kind: draft.kind,
  ...(draft.kind === "visits" && {
    visits: Number(draft.visits),
    usedBefore: Number(draft.usedBefore || 0),
  }),
  startsOn: draft.startsOn,
  endsOn: draft.endsOn || null,
  note: draft.note.trim(),
});

export const isChanged = (base: MembershipDraft, draft: MembershipDraft): boolean =>
  JSON.stringify(base) !== JSON.stringify(draft);
