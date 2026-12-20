import type { MembershipView } from "../../../shared/gym/contract.ts";
import { daysText, visitsText } from "../../../shared/gym/format.ts";

export interface Headline {
  value: number;
  /** the word of the number: visits or days */
  unit: string;
  caption: "visitsLeft" | "daysLeft";
}

const unitOf = (text: string): string => text.slice(text.indexOf(" ") + 1);

/** the one number of a pass: visits left of a pack, days left of an unlimited one */
export function headlineOf({ left, daysLeft }: MembershipView, locale: string): Headline {
  return left === null
    ? { value: daysLeft ?? 0, unit: unitOf(daysText(daysLeft ?? 0, locale)), caption: "daysLeft" }
    : { value: left, unit: unitOf(visitsText(left, locale)), caption: "visitsLeft" };
}
