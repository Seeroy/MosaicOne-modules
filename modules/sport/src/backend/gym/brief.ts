import type { BriefProvider } from "@mosaic/sdk";
import { type NoticeRules, renewed } from "../../domain/gym/notices.ts";
import { type Held, isCurrent } from "../../domain/gym/state.ts";
import { shiftDay } from "../../shared/days.ts";
import { heldBy } from "./actions/held.ts";
import type { Services } from "../services.ts";
import { readRules } from "./settings.ts";
import { gymWordsOf } from "./words.ts";

/** how long a membership that ended or ran out is still worth naming */
const MOURNED_DAYS = 3;

interface Day {
  today: string;
  locale: string;
  rules: NoticeRules;
  /** memberships charged by a visit of the last days */
  visited: ReadonlySet<string | null>;
}

function lineOf({ membership, state }: Held, { today, locale, rules, visited }: Day) {
  const words = gymWordsOf(locale);
  const { club } = membership;
  const { status, end, daysLeft, left, freeze } = state;
  const soon = shiftDay(today, rules.noticeDays);
  if (status === "expired") {
    return end !== null && end >= shiftDay(today, -MOURNED_DAYS) ? words.ended(club, end) : null;
  }
  // a pack has no day it ran out on, the visit that emptied it stands for it
  if (status === "spent") return visited.has(membership.id) ? words.left(club, 0) : null;
  if (status === "frozen") {
    const until = freeze?.until;
    return until && until <= soon ? words.frozenUntil(club, until) : null;
  }
  if (left !== null && left <= rules.lowVisits) return words.left(club, left);
  return end !== null && daysLeft !== null && end <= soon
    ? words.endsSoon(club, end, daysLeft)
    : null;
}

/** the morning names a membership that is running out, a quiet one stays out of the brief */
export function gymBrief(services: Services): BriefProvider {
  return async ({ edition, userId, date, locale, timeZone }) => {
    if (edition !== "morning") return [];
    const [all, rules, recent] = await Promise.all([
      heldBy(services, { userId, timeZone }),
      readRules(services.ctx),
      services.visits.list(userId, { from: shiftDay(date, -MOURNED_DAYS) }),
    ]);
    const day: Day = {
      today: date,
      locale,
      rules,
      visited: new Set(recent.map((visit) => visit.membershipId)),
    };
    // one replaced by another membership is no news, the same rule the reminders follow
    const lines = all
      .filter((held) => !renewed(held, all) && (isCurrent(held) || !all.some(isCurrent)))
      .map((held) => lineOf(held, day))
      .filter((line) => line !== null);
    if (lines.length === 0) return [];
    const words = gymWordsOf(locale);
    return [
      { title: words.module, lines, actions: [{ label: words.open, navigate: "/m/sport/gym" }] },
    ];
  };
}
