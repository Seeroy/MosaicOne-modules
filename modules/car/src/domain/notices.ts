import { addDays } from "@mosaic/sdk";
import { daysBetween } from "../shared/days.ts";

/** a reminder the hub should hold: words and the wall clock it fires at */
export interface Notice {
  title: string;
  at: string;
  /** how many days a reminder that is already there may differ and still stand for this one */
  slack: number;
}

export interface Held {
  id: string;
  text: string;
  at: string;
  past: boolean;
  done: boolean;
}

export const MORNING = "10:00";

/** how long before the end of a cover the owner hears of it */
export const POLICY_NOTICE_DAYS = [30, 7, 1] as const;

export const policyDays = (endsOn: string, now: string) =>
  POLICY_NOTICE_DAYS.map((days) => ({ days, at: `${addDays(endsOn, -days)}T${MORNING}` })).filter(
    (notice) => notice.at > now,
  );

const stands = (held: Held, notice: Notice): boolean =>
  held.text === notice.title &&
  Math.abs(daysBetween(held.at.slice(0, 10), notice.at.slice(0, 10))) <= notice.slack;

/** what to make and what to take away so that the hub holds exactly the notices */
export function diffNotices(
  held: readonly Held[],
  wanted: readonly Notice[],
  /** whether a reminder that has fired and waits for the owner goes too */
  dropFired: boolean,
): { create: Notice[]; remove: string[] } {
  const free = new Set(held);
  const create = wanted.filter((notice) => {
    const found = [...free].find((item) => stands(item, notice));
    if (found) free.delete(found);
    return !found;
  });
  const remove = [...free].filter((item) => !item.done && (dropFired || !item.past));
  return { create, remove: remove.map((item) => item.id) };
}
