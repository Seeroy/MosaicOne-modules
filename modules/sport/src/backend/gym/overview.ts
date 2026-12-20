import type { OwnerContext } from "@mosaic/sdk";
import { chargeFor } from "../../domain/gym/charge.ts";
import type { Visit } from "../../domain/gym/model.ts";
import { byEnd, type Held, isCurrent } from "../../domain/gym/state.ts";
import type { DayWorkouts, MarkableDay, Overview, VisitView } from "../../shared/gym/contract.ts";
import { daysBack, shiftDay, weekStart } from "../../shared/days.ts";
import { BACKDATE_DAYS, VISITS_PAGE } from "../../shared/gym/limits.ts";
import { heldBy, todayOf } from "./actions/held.ts";
import { mustVisit } from "./actions/visits.ts";
import { doneOn } from "./actions/visit-workout.ts";
import { type Around, membershipView, visitView, workoutBrief, workoutsOf } from "./present.ts";
import type { Services } from "../services.ts";
import { readRules } from "./settings.ts";

function markableDay(
  date: string,
  visits: readonly VisitView[],
  memberships: readonly Held[],
): MarkableDay {
  const charge = chargeFor(memberships, date);
  const left = charge.held?.state.left;
  return {
    date,
    visits: visits.filter((visit) => visit.date === date),
    charge: {
      club: charge.held?.membership.club ?? null,
      left: typeof left === "number" ? left - 1 : null,
      reason: charge.reason,
    },
  };
}

export async function gymScreen(
  services: Services,
  who: OwnerContext,
  { shown = VISITS_PAGE }: { shown?: number | undefined },
): Promise<Overview> {
  const today = todayOf(services, who);
  const [memberships, listed, rules, week, month] = await Promise.all([
    heldBy(services, who),
    services.visits.list(who.userId, { limit: Math.max(shown, BACKDATE_DAYS + 1) + 1 }),
    readRules(services.ctx),
    services.visits.list(who.userId, { from: weekStart(today), to: today }),
    services.visits.list(who.userId, { from: `${today.slice(0, 7)}-01`, to: today }),
  ]);
  const recent = await services.visits.list(who.userId, {
    from: shiftDay(today, -BACKDATE_DAYS),
    to: today,
  });
  const workouts = await workoutsOf(services, who.userId, [...listed, ...recent]);
  const around: Around = { memberships, workouts, locale: who.locale };
  const views = (visits: readonly Visit[]) => visits.map((visit) => visitView(visit, around));
  const marked = views(recent);
  return {
    today,
    current: memberships.filter(isCurrent).toSorted(byEnd).map(membershipView),
    past: memberships.filter((held) => !isCurrent(held)).map(membershipView),
    days: daysBack(today, BACKDATE_DAYS).map((date) => markableDay(date, marked, memberships)),
    history: views(listed.slice(0, shown)),
    more: listed.length > shown,
    counts: { week: week.length, month: month.length },
    ...rules,
  };
}

export async function visitScreen(services: Services, who: OwnerContext, id: string) {
  const visit = await mustVisit(services, who.userId, id);
  const [memberships, workouts] = await Promise.all([
    heldBy(services, who),
    workoutsOf(services, who.userId, [visit]),
  ]);
  const around: Around = { memberships, workouts, locale: who.locale };
  return { today: todayOf(services, who), visit: visitView(visit, around) };
}

export async function dayWorkouts(
  services: Services,
  who: OwnerContext,
  date: string,
): Promise<DayWorkouts> {
  const [done, visits] = await Promise.all([
    doneOn(services, who.userId, date),
    services.visits.list(who.userId, { from: date, to: date }),
  ]);
  const taken = new Set(visits.map((visit) => visit.workoutId));
  return {
    workouts: done
      .filter((workout) => !taken.has(workout.id))
      .map((workout) => workoutBrief(workout, who.locale)),
  };
}
