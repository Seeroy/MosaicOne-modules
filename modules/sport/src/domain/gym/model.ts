import type { MembershipKind } from "../../shared/gym/states.ts";

export interface Freeze {
  id: string;
  from: string;
  /** the last frozen day, null until unfrozen */
  until: string | null;
}

export interface Membership {
  id: string;
  club: string;
  kind: MembershipKind;
  /** null for unlimited */
  visitsTotal: number | null;
  usedBefore: number;
  startsOn: string;
  /** the last day as bought, without freezes */
  endsOn: string | null;
  note: string;
  freezes: Freeze[];
}

export interface Visit {
  id: string;
  /** `YYYY-MM-DD` on the owner's calendar */
  date: string;
  ordinal: number;
  time: string | null;
  membershipId: string | null;
  workoutId: string | null;
  /** the workout was written together with the visit and leaves with it */
  ownsWorkout: boolean;
  note: string;
}
