import { defineTool, type ModuleCtx, todayIn } from "@mosaic/sdk";
import { z } from "zod";
import { Currencies, SaveInput } from "../contract.ts";
import { advance, dueOn, monthlyCost } from "../dates.ts";
import { minorFactor, showMoney } from "../money.ts";
import { recordExpense } from "./finance.ts";
import { applyReminders } from "./reminders.ts";
import type { subscriptionsStore } from "./store.ts";

type Store = ReturnType<typeof subscriptionsStore>;

const PERIODS = {
  daily: -1,
  once: 0,
  monthly: 1,
  quarterly: 3,
  semiannual: 6,
  yearly: 12,
} as const;

const Money = z.number().positive().max(20_000_000);
const toMinor = (value: number, currency: string): number =>
  Math.round(value * minorFactor(currency));

export function subscriptionTools(ctx: ModuleCtx, store: Store) {
  const find = async (userId: string, key: string) => {
    const needle = key.trim().toLocaleLowerCase();
    const rows = (await store.list(userId)).filter((row) => !row.archived);
    const exact = rows.filter((row) => row.name.toLocaleLowerCase() === needle);
    const part = rows.filter((row) => row.name.toLocaleLowerCase().includes(needle));
    const hits = exact.length > 0 ? exact : part;
    const [only] = hits;
    if (hits.length === 1 && only) return { row: only };
    return {
      problem:
        hits.length === 0 ? "no such subscription" : "several subscriptions match, name it exactly",
    };
  };

  return [
    defineTool({
      name: "subscriptions.list",
      label: { ru: "Личные подписки", en: "Personal subscriptions" },
      description:
        "List personal subscriptions with price, currency, period, next due date, category and the monthly cost, plus the monthly total per currency. Amounts are in the minor units of the currency. `filter`: active (default), soon (due within a week), trial, archived",
      kind: "read",
      lookup: true,
      input: z.object({
        filter: z.enum(["active", "soon", "trial", "archived"]).default("active"),
      }),
      run: async ({ input, ctx: run }) => {
        const today = todayIn(run.timeZone, new Date());
        const week = new Date(Date.parse(`${today}T00:00:00Z`) + 7 * 86_400_000)
          .toISOString()
          .slice(0, 10);
        const rows = (await store.list(run.userId)).filter((row) => {
          if (input.filter === "archived") return row.archived;
          if (row.archived) return false;
          if (input.filter === "soon") return dueOn(row) <= week;
          if (input.filter === "trial") return row.trial_until !== null;
          return true;
        });
        const perMonth: Record<string, number> = {};
        for (const row of rows) {
          if (row.archived) continue;
          perMonth[row.currency] = Math.round((perMonth[row.currency] ?? 0) + monthlyCost(row));
        }
        return {
          perMonthMinor: perMonth,
          items: rows.slice(0, 60).map((row) => ({
            name: row.name,
            category: row.category,
            amountMinor: row.amount,
            currency: row.currency,
            intervalMonths: row.interval_months,
            dueOn: dueOn(row),
            trial: row.trial_until !== null,
            dailyBalanceMinor: row.balance,
            method: row.method,
            note: row.note,
          })),
        };
      },
    }),
    defineTool({
      name: "subscriptions.add",
      label: { ru: "Новая подписка", en: "New subscription" },
      description:
        "Add a personal subscription. `price` is in whole units of the currency, `period` is how often it is charged (`daily` takes a price per day and a `balance`). `nextOn` is the next charge, today when not named",
      kind: "write",
      input: z.object({
        name: z.string().trim().min(1).max(100),
        price: Money,
        currency: z.enum(Currencies).default("RUB"),
        period: z
          .enum(["daily", "once", "monthly", "quarterly", "semiannual", "yearly"])
          .default("monthly"),
        nextOn: z.iso.date().optional(),
        trialUntil: z.iso.date().optional(),
        balance: Money.optional(),
        category: z.string().trim().max(60).default(""),
      }),
      summary: ({ input }) => `${input.name}: ${input.price} ${input.currency}`,
      preview: async ({ input }) => ({
        kind: "properties",
        rows: [
          { label: "Name", value: input.name },
          { label: "Price", value: `${input.price} ${input.currency}` },
          { label: "Period", value: input.period },
        ],
      }),
      run: async ({ input, ctx: run }) => {
        const today = todayIn(run.timeZone, new Date());
        const months = PERIODS[input.period];
        const amount = toMinor(input.price, input.currency);
        const parsed = SaveInput.safeParse({
          name: input.name,
          category: input.category,
          amount,
          currency: input.currency,
          interval_months: months,
          next_on: input.nextOn ?? today,
          trial_until: months === -1 ? null : (input.trialUntil ?? null),
          balance: months === -1 ? toMinor(input.balance ?? input.price, input.currency) : null,
          archived: false,
          icon: null,
          tone: null,
          logo: null,
          note: "",
          url: "",
          method: "",
          reminder_days: [1],
          finance: true,
        });
        if (!parsed.success) return { added: false, problem: parsed.error.issues[0]?.message };
        const saved = await store.save(run.userId, parsed.data);
        if (!saved || saved === "changed") return { added: false };
        const row = await store.get(run.userId, saved.id);
        if (row) await applyReminders(ctx, run, row, []);
        return { added: true, id: saved.id };
      },
    }),
    defineTool({
      name: "subscriptions.pay",
      label: { ru: "Оплата подписки", en: "Subscription payment" },
      description:
        "Record a payment of a personal subscription and move its next charge (a daily one is topped up instead). `subscription` is its name. `amount` is in whole units, the price when not named. `periods` renews several periods at once. Do not call it twice for one payment",
      kind: "write",
      input: z.object({
        subscription: z.string().trim().min(1).max(100),
        amount: Money.optional(),
        paidOn: z.iso.date().optional(),
        periods: z.number().int().min(1).max(60).default(1),
      }),
      summary: ({ input }) => input.subscription,
      preview: async ({ input, ctx: run }) => {
        const found = await find(run.userId, input.subscription);
        if (!found.row) return { kind: "summary", text: input.subscription };
        const { row } = found;
        const next = row.balance === null ? advance(row, input.periods) : undefined;
        return {
          kind: "properties",
          rows: [
            { label: "Subscription", value: row.name },
            {
              label: "Amount",
              value:
                input.amount === undefined
                  ? showMoney(row.amount * input.periods, row.currency, run.locale)
                  : `${input.amount} ${row.currency}`,
            },
            ...(next ? [{ label: "Next charge", value: next }] : []),
          ],
        };
      },
      run: async ({ input, ctx: run }) => {
        const found = await find(run.userId, input.subscription);
        if (!found.row) return { paid: false, problem: found.problem };
        const { row } = found;
        const today = todayIn(run.timeZone, new Date());
        const paidOn = input.paidOn ?? today;
        if (paidOn > today) return { paid: false, problem: "the date is in the future" };
        const periods = row.balance === null ? input.periods : 1;
        const amount = input.amount ? toMinor(input.amount, row.currency) : row.amount * periods;
        const id = crypto.randomUUID();
        const paid = await store.pay(run.userId, {
          id,
          subscription_id: row.id,
          amount,
          paid_on: paidOn,
          renew: true,
          periods,
          new_amount: null,
          revision: row.revision,
        });
        if (typeof paid !== "object") return { paid: false, problem: paid ?? "not found" };
        if (paid.finance) {
          await recordExpense(ctx, run.userId, {
            id: paid.id,
            amount,
            currency: paid.currency,
            paid_on: paidOn,
            name: paid.name,
          });
        }
        const fresh = await store.get(run.userId, row.id);
        if (fresh) {
          await applyReminders(ctx, run, fresh, fresh.reminder_days);
          return { paid: true, dueOn: dueOn(fresh) };
        }
        return { paid: true };
      },
    }),
  ];
}
