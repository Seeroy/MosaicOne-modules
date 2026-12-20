import { z } from "zod";
import { ICONS, MAX_REMINDERS } from "./catalog.ts";

export const Day = z.iso.date().refine((date) => date >= "1900-01-01" && date <= "9800-12-31");
export const Id = z.uuid();
export const MAX_BALANCE_DAYS = 36_500;
export const MAX_PERIODS = 60;
export const Amount = z.number().int().positive().max(2_000_000_000);
export const Currencies = [
  "RUB",
  "USD",
  "EUR",
  "GBP",
  "CNY",
  "KZT",
  "BYN",
  "UAH",
  "PLN",
  "GEL",
  "TRY",
  "JPY",
  "KRW",
] as const;

// a picture made small on the device, kept in the row itself
export const Logo = z
  .string()
  .max(60_000)
  .regex(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/);

const Link = z
  .string()
  .trim()
  .max(300)
  .refine((value) => value === "" || /^https?:\/\/\S+$/i.test(value));

export const SubscriptionInput = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.string().trim().max(60),
  amount: Amount,
  currency: z.enum(Currencies),
  interval_months: z.number().int().min(-1).max(120),
  next_on: Day,
  trial_until: Day.nullable(),
  balance: z.number().int().min(0).max(2_000_000_000).nullable(),
  archived: z.boolean(),
  icon: z.enum(ICONS).nullable(),
  tone: z.number().int().min(1).max(7).nullable(),
  logo: Logo.nullable(),
  note: z.string().trim().max(500),
  url: Link,
  method: z.string().trim().max(60),
  reminder_days: z
    .array(z.number().int().min(0).max(60))
    .max(MAX_REMINDERS)
    .refine((days) => new Set(days).size === days.length),
  finance: z.boolean(),
});

const Revision = z.number().int().positive();
export const SaveInput = SubscriptionInput.extend({
  id: Id.optional(),
  revision: Revision.optional(),
})
  .refine((row) => (row.id === undefined) === (row.revision === undefined))
  .refine((row) =>
    row.interval_months === -1
      ? row.balance !== null &&
        row.trial_until === null &&
        row.balance / row.amount <= MAX_BALANCE_DAYS
      : row.balance === null,
  );
export const PaymentInput = z.object({
  id: Id,
  subscription_id: Id,
  amount: Amount,
  paid_on: Day,
  renew: z.boolean(),
  periods: z.number().int().min(1).max(MAX_PERIODS),
  new_amount: Amount.nullable(),
  revision: Revision,
});
export const RemoveInput = z.object({ id: Id });

export const Subscription = SubscriptionInput.extend({
  id: Id,
  revision: Revision,
  anchor_day: z.number().int().min(1).max(31),
});
export const Payment = PaymentInput.omit({
  renew: true,
  revision: true,
  periods: true,
  new_amount: true,
}).extend({
  currency: z.enum(Currencies),
});
export const Overview = z.object({
  today: Day,
  subscriptions: z.array(Subscription),
  payments: z.array(Payment),
});
export const Saved = z.object({ id: Id });
export const FaviconInput = z.object({ url: Link.refine((value) => value !== "") });
export const Favicon = z.object({ logo: Logo });
export const Removed = z.object({ removed: z.boolean() });
export type Subscription = z.output<typeof Subscription>;
export type Payment = z.output<typeof Payment>;
export type Overview = z.output<typeof Overview>;
