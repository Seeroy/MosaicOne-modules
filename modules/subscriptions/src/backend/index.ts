import { defineBackend, invalidRequest, NOT_FOUND, todayIn } from "@mosaic/sdk";
import { FaviconInput, Overview, PaymentInput, RemoveInput, SaveInput } from "../contract.ts";
import { siteLogo } from "./favicon.ts";
import { recordExpense, removeExpense } from "./finance.ts";
import { applyReminders, dropReminders } from "./reminders.ts";
import { subscriptionsStore } from "./store.ts";
import { subscriptionTools } from "./tools.ts";

export default defineBackend({
  activate(ctx) {
    const store = subscriptionsStore(ctx);
    ctx.http.routes([
      {
        method: "GET",
        path: "/overview",
        handler: async ({ userId, timeZone }) => ({
          status: 200,
          body: Overview.parse({
            today: todayIn(timeZone, new Date()),
            subscriptions: await store.list(userId),
            payments: await store.payments(userId),
          }),
        }),
      },
      {
        method: "POST",
        path: "/subscription",
        handler: async ({ userId, locale, timeZone, body }) => {
          const input = SaveInput.safeParse(body);
          if (!input.success) return invalidRequest(input.error);
          const saved = await store.save(userId, input.data);
          if (saved === "changed") return { status: 409, body: { code: "SUBSCRIPTION_CHANGED" } };
          if (!saved) return NOT_FOUND;
          const row = await store.get(userId, saved.id);
          if (row) await applyReminders(ctx, { userId, locale, timeZone }, row, saved.before);
          return { status: 200, body: { id: saved.id } };
        },
      },
      {
        method: "POST",
        path: "/payment",
        handler: async ({ userId, locale, timeZone, body }) => {
          const input = PaymentInput.refine(
            (value) => value.paid_on <= todayIn(timeZone, new Date()),
          ).safeParse(body);
          if (!input.success) return invalidRequest(input.error);
          const saved = await store.pay(userId, input.data);
          if (saved === "invalidBalance") return { status: 422, body: { code: "BAD_BALANCE" } };
          if (saved === "changed") return { status: 409, body: { code: "SUBSCRIPTION_CHANGED" } };
          if (!saved) return NOT_FOUND;
          if (saved.created) {
            if (saved.finance) {
              await recordExpense(ctx, userId, {
                id: saved.id,
                amount: input.data.amount,
                currency: saved.currency,
                paid_on: input.data.paid_on,
                name: saved.name,
              });
            }
            const row = await store.get(userId, input.data.subscription_id);
            if (row) {
              await applyReminders(ctx, { userId, locale, timeZone }, row, row.reminder_days);
            }
          }
          return { status: 200, body: { id: saved.id } };
        },
      },
      {
        method: "POST",
        path: "/favicon",
        handler: async ({ body }) => {
          const input = FaviconInput.safeParse(body);
          if (!input.success) return invalidRequest(input.error);
          const logo = await siteLogo(ctx, input.data.url);
          return logo ? { status: 200, body: { logo } } : NOT_FOUND;
        },
      },
      {
        method: "POST",
        path: "/payment/delete",
        handler: async ({ userId, body }) => {
          const input = RemoveInput.safeParse(body);
          if (!input.success) return invalidRequest(input.error);
          const removed = await store.removePayment(userId, input.data.id);
          if (removed) await removeExpense(ctx, userId, input.data.id);
          return { status: 200, body: { removed } };
        },
      },
      {
        method: "POST",
        path: "/subscription/delete",
        handler: async ({ userId, body }) => {
          const input = RemoveInput.safeParse(body);
          if (!input.success) return invalidRequest(input.error);
          const removed = await store.removeSubscription(userId, input.data.id);
          if (!removed) return NOT_FOUND;
          await dropReminders(ctx, userId, input.data.id, removed.reminderDays);
          for (const id of removed.paymentIds) await removeExpense(ctx, userId, id);
          return { status: 200, body: { removed: true } };
        },
      },
    ]);
    ctx.tools.register(subscriptionTools(ctx, store));
  },
});
