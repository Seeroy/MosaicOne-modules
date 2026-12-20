import { type OwnerContext, utcToLocal } from "@mosaic/sdk";
import { type NoticeKind, noticesFor, type Wanted } from "../../../domain/gym/notices.ts";
import { membershipRef } from "../reminders.ts";
import type { Services } from "../../services.ts";
import { readRules } from "../settings.ts";
import type { Notice } from "../../stores/notice-store.ts";
import { gymWordsOf } from "../words.ts";
import { heldBy } from "./held.ts";

const slot = (membershipId: string, kind: NoticeKind): string => `${membershipId}/${kind}`;

const titleOf = (wanted: Wanted, locale: string): string => {
  const words = gymWordsOf(locale);
  const { club } = wanted.held.membership;
  return wanted.kind === "end" ? words.ends(club, wanted.end) : words.left(club, wanted.left);
};

/** takes back a reminder that has not fired yet, one that has stays in the history */
async function withdraw(
  services: Services,
  userId: string,
  notice: Notice,
  now: string,
): Promise<void> {
  if (notice.reminderId && notice.at > now) {
    await services.reminders.remove(userId, notice.membershipId, notice.reminderId);
  }
  await services.notices.remove(userId, notice.membershipId, notice.kind);
}

/** hands a notice to the reminders; with nobody to keep it the hub is told itself once its day comes */
async function place(
  services: Services,
  who: OwnerContext,
  wanted: Wanted,
  at: string,
  now: string,
): Promise<void> {
  const { id } = wanted.held.membership;
  const title = titleOf(wanted, who.locale);
  const reminderId = await services.reminders.add(who.userId, id, title, at);
  const due = wanted.kind === "left" || at.slice(0, 10) <= now.slice(0, 10);
  const sent = reminderId === null && due;
  if (sent) {
    await services.ctx.notify.send({
      userId: who.userId,
      title,
      key: `${wanted.kind}:${id}`,
      ref: membershipRef(id),
      actions: [{ label: gymWordsOf(who.locale).open, navigate: `/m/sport/gym/memberships/${id}` }],
    });
  }
  await services.notices.put(who.userId, {
    membershipId: id,
    kind: wanted.kind,
    key: wanted.key,
    at,
    reminderId,
    sent,
  });
}

/** brings the reminders in line with the memberships as they are now; run after every write */
export async function syncNotices(services: Services, who: OwnerContext): Promise<void> {
  const now = utcToLocal(services.now(), who.timeZone);
  const [all, rules, told] = await Promise.all([
    heldBy(services, who),
    readRules(services.ctx),
    services.notices.list(who.userId),
  ]);
  const before = new Map(told.map((notice) => [slot(notice.membershipId, notice.kind), notice]));
  for (const wanted of noticesFor(all, rules, now)) {
    const key = slot(wanted.held.membership.id, wanted.kind);
    const notice = before.get(key);
    before.delete(key);
    const same = notice?.key === wanted.key;
    if (same && (notice.reminderId !== null || notice.sent)) continue;
    if (notice && !same) await withdraw(services, who.userId, notice, now);
    // a retry keeps the day first promised, or a missing reminders module would put it off forever
    await place(services, who, wanted, same ? notice.at : wanted.at, now);
  }
  for (const notice of before.values()) await withdraw(services, who.userId, notice, now);
}

/** takes back everything promised about a membership that is about to go */
export async function forgetNotices(
  services: Services,
  who: OwnerContext,
  membershipId: string,
): Promise<void> {
  const now = utcToLocal(services.now(), who.timeZone);
  const told = await services.notices.list(who.userId);
  for (const notice of told.filter((item) => item.membershipId === membershipId)) {
    await withdraw(services, who.userId, notice, now);
  }
}

/** the write already stands, a reminder that could not be placed is retried by the daily run */
export async function settle(services: Services, who: OwnerContext): Promise<void> {
  try {
    await syncNotices(services, who);
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);
    services.ctx.logger.warn("membership reminders were not brought up to date", { reason });
  }
  await services.changed(who.userId);
}
