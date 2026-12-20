import { addDays, type EntityRef, type OwnerContext, utcToLocal } from "@mosaic/sdk";
import { diffNotices, MORNING, type Notice, policyDays } from "../../domain/notices.ts";
import { activeSnooze, type DueStatus } from "../../domain/reminder-status.ts";
import { dayOf } from "../../shared/days.ts";
import { POLICY_KINDS } from "../../shared/kinds.ts";
import { type RemindersClient, remindersOf } from "../clients/reminders.ts";
import type { Car, Reminder } from "../model.ts";
import { MODULE_ID } from "../module.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { todayOf } from "./cars.ts";
import { summaryOf } from "./overview.ts";
import { reminderStates } from "./reminders.ts";

// the reminders of mosaic.reminders mirror what the garage says: maintenance by its due day, covers before their end

const MIRRORED = "mirrored";
/** an estimate by distance moves with every record, a reminder two days off still serves */
const ESTIMATE_SLACK = 3;
const SOON_MS = 2 * 60_000;

type ThingKind = "service" | "policy";

interface Thing {
  kind: ThingKind;
  id: string;
}

const refOf = ({ kind, id }: Thing): EntityRef => ({ module: MODULE_ID, entity: kind, id });

const keyOf = ({ kind, id }: Thing): string => `${kind}:${id}`;

const thingOf = (key: string): Thing => {
  const [kind, id = ""] = key.split(":");
  return { kind: kind === "policy" ? "policy" : "service", id };
};

async function mirror(
  hub: RemindersClient,
  thing: Thing,
  wanted: readonly Notice[],
  dropFired: boolean,
): Promise<void> {
  const ref = refOf(thing);
  const { create, remove } = diffNotices(await hub.about(ref), wanted, dropFired);
  await hub.remove(ref, remove);
  for (const notice of create) await hub.create(ref, notice.title, notice.at);
}

/** the day maintenance is due by whichever comes first, months or distance at the present pace */
function dueNotice(
  status: DueStatus,
  title: string,
  who: OwnerContext,
  earliest: string,
): Notice[] {
  const byTime = status.dueAt && dayOf(status.dueAt, who.timeZone);
  const byKm = status.kmAt && dayOf(status.kmAt, who.timeZone);
  const day = [byTime, byKm].filter((item) => item !== null).toSorted()[0];
  if (!day) return [];
  const at = `${day}T${MORNING}`;
  return [{ title, at: at > earliest ? at : earliest, slack: day === byTime ? 0 : ESTIMATE_SLACK }];
}

/** the morning a snoozed reminder speaks again, null once the snooze is over */
function snoozeEnd(reminder: Reminder, today: string): string | null {
  const day = activeSnooze(reminder.snoozedUntil, today);
  return day && `${day}T${MORNING}`;
}

async function mirrorService(
  services: Services,
  hub: RemindersClient,
  who: OwnerContext,
  car: Car,
  reminder: Reminder,
  status: DueStatus,
): Promise<void> {
  const thing: Thing = { kind: "service", id: reminder.id };
  const title = wordsOf(who.locale)("hubReminder.service", {
    title: reminder.title,
    car: car.name,
  });
  const soon = utcToLocal(new Date(services.now().getTime() + SOON_MS), who.timeZone);
  if (!reminder.active) return mirror(hub, thing, [], true);
  const snoozed = snoozeEnd(reminder, todayOf(services, who));
  if (snoozed) {
    // quiet until its morning, whatever the due day says
    const due = status.state === "overdue" ? [] : dueNotice(status, title, who, snoozed);
    const again = status.state === "ok" ? [] : [{ title, at: snoozed, slack: 0 }];
    return mirror(hub, thing, due.length > 0 ? due : again, true);
  }
  if (status.state !== "overdue") {
    return mirror(hub, thing, dueNotice(status, title, who, soon), true);
  }
  // overdue is said once: one that fired on the due day counts, even if it was marked done since
  if (reminder.notifiedAt) return;
  const dueDay = status.dueAt && dayOf(status.dueAt, who.timeZone);
  const held = await hub.about(refOf(thing));
  const said = held.some(
    (item) => item.past && (!item.done || (dueDay !== null && item.at.slice(0, 10) >= dueDay)),
  );
  if (!said) {
    await mirror(hub, thing, [{ title, at: soon, slack: 0 }], true);
  }
  await services.reminders.notified(who.userId, reminder.id, services.now());
}

function policyNotices(
  car: Car,
  policy: { kind: (typeof POLICY_KINDS)[number]; endsOn: string },
  who: OwnerContext,
  now: string,
): Notice[] {
  const t = wordsOf(who.locale);
  return policyDays(policy.endsOn, now).map(({ days, at }) => ({
    title: t("hubReminder.policy", {
      kind: t(`policyKinds.${policy.kind}`),
      car: car.name,
      n: days,
    }),
    at,
    slack: 0,
  }));
}

/** mirrors one car and tells which things it holds reminders about */
async function mirrorCar(
  services: Services,
  hub: RemindersClient,
  who: OwnerContext,
  car: Car,
): Promise<string[]> {
  const held: string[] = [];
  const summary = await summaryOf(services, who, car);
  for (const { reminder, status } of await reminderStates(services, who, car, summary.kmPerDay)) {
    await mirrorService(services, hub, who, car, reminder, status);
    held.push(keyOf({ kind: "service", id: reminder.id }));
  }
  const policies = await services.policies.list(who.userId, car.id);
  const now = utcToLocal(services.now(), who.timeZone);
  const ended = addDays(todayOf(services, who), -1);
  for (const kind of POLICY_KINDS) {
    // only the cover that runs the longest asks to be renewed
    const latest = policies.find((policy) => policy.kind === kind);
    if (!latest || latest.endsOn < ended) continue;
    const thing: Thing = { kind: "policy", id: latest.id };
    await mirror(hub, thing, policyNotices(car, latest, who, now), false);
    held.push(keyOf(thing));
  }
  return held;
}

async function mirrorGarage(services: Services, who: OwnerContext): Promise<void> {
  const hub = remindersOf(services.ctx, who.userId);
  const kept = await services.ctx.kv.get(who.userId, MIRRORED);
  const before = Array.isArray(kept) ? kept.filter((key) => typeof key === "string") : [];
  const now: string[] = [];
  for (const car of await services.cars.list(who.userId)) {
    if (car.archivedAt === null) now.push(...(await mirrorCar(services, hub, who, car)));
  }
  // whatever was deleted, archived or renewed since loses its reminders
  for (const key of before.filter((item) => !now.includes(item))) {
    await mirror(hub, thingOf(key), [], true);
  }
  await services.ctx.kv.set(who.userId, MIRRORED, now);
}

/** a hub that cannot keep reminders must not fail the write that asked for them */
async function onePass(services: Services, who: OwnerContext): Promise<void> {
  try {
    await mirrorGarage(services, who);
  } catch (error: unknown) {
    services.ctx.logger.warn("reminders were not brought up to date", { error: String(error) });
  }
}

// events of quick writes arrive together, and two passes at once would make every reminder twice
const latest = new Map<string, Promise<void>>();
const waiting = new Map<string, Promise<void>>();

export function syncHubReminders(services: Services, who: OwnerContext): Promise<void> {
  // a pass that has not started yet will see this change as well
  const queued = waiting.get(who.userId);
  if (queued) return queued;
  const next = (latest.get(who.userId) ?? Promise.resolve()).then(() => {
    waiting.delete(who.userId);
    return onePass(services, who);
  });
  latest.set(who.userId, next);
  waiting.set(who.userId, next);
  return next;
}
