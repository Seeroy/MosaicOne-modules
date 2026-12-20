import { type ModuleCtx, utcToLocal } from "@mosaic/sdk";
import type { Subscription } from "../contract.ts";
import { addDays, dueOn } from "../dates.ts";
import { showMoney } from "../money.ts";

const TIME = "09:00";

type Reminded = Pick<
  Subscription,
  | "id"
  | "name"
  | "amount"
  | "currency"
  | "next_on"
  | "trial_until"
  | "balance"
  | "archived"
  | "reminder_days"
>;

export const reminderKey = (id: string, daysBefore: number): string => `due:${id}:${daysBefore}`;

function words(locale: string, row: Reminded, daysBefore: number): { title: string; body: string } {
  const ru = locale.toLowerCase().startsWith("ru");
  const when =
    daysBefore === 0
      ? ru
        ? "сегодня"
        : "today"
      : daysBefore === 1
        ? ru
          ? "завтра"
          : "tomorrow"
        : ru
          ? `через ${daysBefore} дн.`
          : `in ${daysBefore} days`;
  const kind = row.balance !== null ? "daily" : row.trial_until ? "trial" : "charge";
  const title = {
    charge: ru ? `Списание ${when}: ${row.name}` : `Charge ${when}: ${row.name}`,
    trial: ru
      ? `Пробный период заканчивается ${when}: ${row.name}`
      : `Trial ends ${when}: ${row.name}`,
    daily: ru ? `Баланс закончится ${when}: ${row.name}` : `Balance runs out ${when}: ${row.name}`,
  }[kind];
  return { title, body: showMoney(row.amount, row.currency, locale) };
}

/** puts the reminders of one subscription in line with its dates; `before` are the days it had until now */
export async function applyReminders(
  ctx: ModuleCtx,
  who: { userId: string; locale: string; timeZone: string },
  row: Reminded,
  before: readonly number[],
): Promise<void> {
  const now = utcToLocal(new Date(), who.timeZone);
  const today = now.slice(0, 10);
  const wanted = new Map<number, string>();
  if (!row.archived) {
    const due = dueOn(row);
    for (const daysBefore of row.reminder_days) {
      const day = addDays(due, -daysBefore);
      const at = `${day}T${TIME}`;
      if (day >= today && at > now) wanted.set(daysBefore, at);
    }
  }
  for (const daysBefore of new Set([...before, ...row.reminder_days])) {
    const at = wanted.get(daysBefore);
    if (at === undefined) {
      await ctx.scheduler.cancel(who.userId, reminderKey(row.id, daysBefore));
      continue;
    }
    await ctx.scheduler.at({
      userId: who.userId,
      key: reminderKey(row.id, daysBefore),
      at,
      timeZone: who.timeZone,
      ...words(who.locale, row, daysBefore),
    });
  }
}

/** a subscription is gone: none of its reminders stays */
export async function dropReminders(
  ctx: ModuleCtx,
  userId: string,
  id: string,
  days: readonly number[],
): Promise<void> {
  for (const daysBefore of days) await ctx.scheduler.cancel(userId, reminderKey(id, daysBefore));
}
