import { type OwnerContext, refType, todayIn } from "@mosaic/sdk";
import type { Limit } from "../../domain/model.ts";
import { type LimitState, limitState } from "../../domain/limits.ts";
import { tally } from "../../domain/tally.ts";
import { rangeOf, shiftDay, weekStart } from "../../shared/days.ts";
import { ScreenTimeError } from "../../domain/errors.ts";
import type { LimitFields } from "../../shared/input.ts";
import { MINUTES_IN_DAY } from "../../shared/limits.ts";
import { MODULE_ID } from "../module.ts";
import type { Services } from "../services.ts";
import { limitWarning } from "../words.ts";
import { type Book, mustCategory, readBook } from "./book.ts";

export async function saveLimit(
  services: Services,
  who: OwnerContext,
  fields: LimitFields,
): Promise<Limit> {
  if (fields.categoryId !== null) mustCategory(await readBook(services, who), fields.categoryId);
  if (fields.period === "day" && fields.minutes > MINUTES_IN_DAY) {
    throw new ScreenTimeError("SCREENTIME_INVALID", "a day has 1440 minutes");
  }
  const limit = await services.limits.put(who.userId, fields);
  await services.limits.forgetWarnings(limit.id);
  await services.changed(who.userId);
  await warnOfLimits(services, who, todayIn(who.timeZone, services.now()));
  return limit;
}

export async function removeLimit(services: Services, userId: string, id: string): Promise<void> {
  if (!(await services.limits.remove(userId, id))) {
    throw new ScreenTimeError("SCREENTIME_NOT_FOUND", "no limit with this id");
  }
  await services.changed(userId);
}

/** takes a change of a limit back; one the owner has removed since stays removed */
export async function takeBackLimit(
  services: Services,
  who: OwnerContext,
  { id, before }: { id: string; before: LimitFields | null },
): Promise<void> {
  const there = (await services.limits.list(who.userId)).some((limit) => limit.id === id);
  if (!there) return;
  if (before) await saveLimit(services, who, before);
  else await removeLimit(services, who.userId, id);
}

/** figures of long ago are history being filled in, nobody wants a warning about them */
const isFresh = (state: LimitState, today: string): boolean => {
  const yesterday = shiftDay(today, -1);
  return state.limit.period === "day"
    ? state.from === today || state.from === yesterday
    : state.from === weekStart(today) || state.from === weekStart(yesterday);
};

async function send(
  services: Services,
  who: OwnerContext,
  state: LimitState,
  book: Book,
): Promise<void> {
  const { limit, from } = state;
  if (!(await services.limits.claimWarning(limit.id, from))) return;
  const category = book.categories.find((item) => item.id === limit.categoryId);
  const words = limitWarning(who.locale, state, category?.name ?? null);
  try {
    await services.ctx.notify.send({
      userId: who.userId,
      title: words.title,
      body: words.body,
      key: `limit:${limit.id}:${from}`,
      ref: { type: refType(MODULE_ID, "day"), id: from },
      actions: [{ label: words.open, navigate: `/m/screentime/${from}` }],
    });
  } catch (error: unknown) {
    // the figures are saved either way, the next change tries the warning again
    await services.limits.dropWarning(limit.id, from);
    services.ctx.logger.warn("a limit warning was not sent", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/** limits only warn: one notification per limit and day or week */
export async function warnOfLimits(
  services: Services,
  who: OwnerContext,
  date: string,
): Promise<void> {
  const limits = (await services.limits.list(who.userId)).filter(
    (limit) => limit.enabled && limit.channel === "notify",
  );
  if (limits.length === 0) return;
  const book = await readBook(services, who);
  const week = rangeOf("week", date);
  const [days, items] = await Promise.all([
    services.usage.days(who.userId, week),
    services.usage.items(who.userId, week),
  ]);
  const tallies = tally(days, items, book.rules);
  const today = todayIn(who.timeZone, services.now());
  for (const limit of limits) {
    const state = limitState(limit, tallies, date);
    if (state.over && isFresh(state, today)) await send(services, who, state, book);
  }
}
