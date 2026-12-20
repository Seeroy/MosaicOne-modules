import type { Generated, ModuleCtx } from "@mosaic/sdk";
import type { z } from "zod";
import {
  MAX_BALANCE_DAYS,
  type Payment,
  type PaymentInput,
  type SaveInput,
  type Subscription,
} from "../contract.ts";
import { advance, remainingBalance } from "../dates.ts";

interface Database {
  subscription: Omit<Subscription, "id" | "revision"> & {
    id: Generated<string>;
    revision: Generated<number>;
    user_id: string;
  };
  payment: Payment & { user_id: string };
}

export type Paid =
  | { id: string; name: string; currency: Payment["currency"]; finance: boolean; created: boolean }
  | "invalidBalance"
  | "changed"
  | undefined;

export function subscriptionsStore(ctx: Pick<ModuleCtx, "db">) {
  const db = ctx.db<Database>();

  return {
    list: (userId: string) =>
      db
        .selectFrom("subscription")
        .selectAll()
        .where("user_id", "=", userId)
        .orderBy("archived")
        .orderBy("next_on")
        .orderBy("id")
        .execute(),
    get: (userId: string, id: string) =>
      db
        .selectFrom("subscription")
        .selectAll()
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst(),
    payments: (userId: string) =>
      db
        .selectFrom("payment")
        .selectAll()
        .where("user_id", "=", userId)
        .orderBy("paid_on", "desc")
        .orderBy("id", "desc")
        .execute(),
    save: (userId: string, { id, revision, ...values }: z.output<typeof SaveInput>) =>
      db.transaction().execute(async (tx) => {
        if (!id) {
          const added = await tx
            .insertInto("subscription")
            .values({ ...values, user_id: userId, anchor_day: Number(values.next_on.slice(-2)) })
            .returning("id")
            .executeTakeFirstOrThrow();
          return { ...added, before: [] };
        }
        const previous = await tx
          .selectFrom("subscription")
          .select(["next_on", "anchor_day", "revision", "reminder_days"])
          .where("user_id", "=", userId)
          .where("id", "=", id)
          .forUpdate()
          .executeTakeFirst();
        if (!previous) return undefined;
        if (previous.revision !== revision) return "changed" as const;
        const anchor_day =
          previous.next_on === values.next_on
            ? previous.anchor_day
            : Number(values.next_on.slice(-2));
        const saved = await tx
          .updateTable("subscription")
          .set({ ...values, anchor_day, revision: previous.revision + 1 })
          .where("user_id", "=", userId)
          .where("id", "=", id)
          .returning("id")
          .executeTakeFirst();
        return saved && { ...saved, before: previous.reminder_days };
      }),
    pay: (
      userId: string,
      { renew, revision, periods, new_amount, ...input }: z.output<typeof PaymentInput>,
    ): Promise<Paid> =>
      db.transaction().execute(async (tx) => {
        const subscription = await tx
          .selectFrom("subscription")
          .selectAll()
          .where("user_id", "=", userId)
          .where("id", "=", input.subscription_id)
          .forUpdate()
          .executeTakeFirst();
        if (!subscription) return undefined;
        const known = {
          name: subscription.name,
          currency: subscription.currency,
          finance: subscription.finance,
        };
        const existing = await tx
          .selectFrom("payment")
          .select("id")
          .where("user_id", "=", userId)
          .where("id", "=", input.id)
          .where("subscription_id", "=", subscription.id)
          .executeTakeFirst();
        if (existing) return { ...existing, ...known, created: false };
        if (subscription.revision !== revision) return "changed";
        const price = new_amount ?? subscription.amount;
        const balance =
          subscription.balance === null
            ? null
            : remainingBalance(
                subscription.amount,
                subscription.balance,
                subscription.next_on,
                input.paid_on,
              ) + input.amount;
        if (
          renew &&
          balance !== null &&
          (input.paid_on < subscription.next_on ||
            balance > 2_000_000_000 ||
            balance / price > MAX_BALANCE_DAYS)
        ) {
          return "invalidBalance";
        }
        const inserted = await tx
          .insertInto("payment")
          .values({ ...input, user_id: userId, currency: subscription.currency })
          .onConflict((conflict) => conflict.columns(["user_id", "id"]).doNothing())
          .returning("id")
          .executeTakeFirst();
        if (!inserted) return undefined;
        const kept = { ...inserted, ...known, created: true };
        if (!renew) {
          if (new_amount !== null) {
            await tx
              .updateTable("subscription")
              .where("user_id", "=", userId)
              .where("id", "=", subscription.id)
              .set({ amount: new_amount, revision: revision + 1 })
              .execute();
          }
          return kept;
        }
        if (balance !== null) {
          await tx
            .updateTable("subscription")
            .where("user_id", "=", userId)
            .where("id", "=", subscription.id)
            .set({ balance, amount: price, next_on: input.paid_on, revision: revision + 1 })
            .execute();
          return kept;
        }
        const anchor = subscription.trial_until
          ? Number(subscription.trial_until.slice(-2))
          : subscription.anchor_day;
        await tx
          .updateTable("subscription")
          .where("user_id", "=", userId)
          .where("id", "=", subscription.id)
          .set({
            revision: revision + 1,
            amount: price,
            next_on: advance(subscription, periods),
            anchor_day: anchor,
            trial_until: null,
            archived: subscription.archived || subscription.interval_months === 0,
          })
          .execute();
        return kept;
      }),
    removePayment: async (userId: string, id: string) =>
      Boolean(
        await db
          .deleteFrom("payment")
          .where("user_id", "=", userId)
          .where("id", "=", id)
          .returning("id")
          .executeTakeFirst(),
      ),
    removeSubscription: (userId: string, id: string) =>
      db.transaction().execute(async (tx) => {
        const row = await tx
          .selectFrom("subscription")
          .select("reminder_days")
          .where("user_id", "=", userId)
          .where("id", "=", id)
          .forUpdate()
          .executeTakeFirst();
        if (!row) return undefined;
        const payments = await tx
          .selectFrom("payment")
          .select("id")
          .where("user_id", "=", userId)
          .where("subscription_id", "=", id)
          .execute();
        await tx
          .deleteFrom("subscription")
          .where("user_id", "=", userId)
          .where("id", "=", id)
          .execute();
        return {
          reminderDays: row.reminder_days,
          paymentIds: payments.map((payment) => payment.id),
        };
      }),
  };
}
