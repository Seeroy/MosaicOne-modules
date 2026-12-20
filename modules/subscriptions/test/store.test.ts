import { afterAll, beforeAll, expect, test } from "bun:test";
import { startModuleDatabase } from "@mosaic/sdk/testing";
import { Kysely, PostgresDialect } from "kysely";
import { Pool } from "pg";
import type { z } from "zod";
import type { PaymentInput, SaveInput } from "../src/contract.ts";
import { subscriptionsStore } from "../src/backend/store.ts";

const user = crypto.randomUUID();
let pool: Pool;
let stop: () => Promise<void>;
let store: ReturnType<typeof subscriptionsStore>;

beforeAll(async () => {
  const database = await startModuleDatabase({
    slug: "subscriptions",
    migrations: new URL("../migrations/", import.meta.url),
  });
  pool = new Pool({ connectionString: database.url, options: `-c search_path=${database.schema}` });
  store = subscriptionsStore({
    db: <Tables>() => new Kysely<Tables>({ dialect: new PostgresDialect({ pool }) }),
  });
  stop = async () => {
    await pool.end();
    await database.stop();
  };
}, 120_000);

afterAll(async () => stop());

const base: z.output<typeof SaveInput> = {
  name: "Acme",
  category: "video",
  amount: 39900,
  currency: "RUB",
  interval_months: 1,
  next_on: "2027-01-31",
  trial_until: null,
  balance: null,
  archived: false,
  icon: "film-slate",
  tone: 3,
  logo: null,
  note: "",
  url: "https://acme.test",
  method: "card",
  reminder_days: [0, 3],
  finance: true,
};

const pay = (id: string, revision: number, extra: Partial<z.output<typeof PaymentInput>> = {}) => ({
  id: crypto.randomUUID(),
  subscription_id: id,
  amount: 39900,
  paid_on: "2027-01-31",
  renew: true,
  periods: 1,
  new_amount: null,
  revision,
  ...extra,
});

test("a new subscription keeps its look and reminders", async () => {
  const saved = await store.save(user, base);
  if (!saved || saved === "changed") throw new Error("not saved");
  const row = await store.get(user, saved.id);
  expect(row?.icon).toBe("film-slate");
  expect(row?.reminder_days).toEqual([0, 3]);
  expect(row?.anchor_day).toBe(31);
});

test("a payment for three periods moves the date three periods and keeps the day", async () => {
  const saved = await store.save(user, { ...base, name: "Three" });
  if (!saved || saved === "changed") throw new Error("not saved");
  const paid = await store.pay(user, pay(saved.id, 1, { periods: 3, amount: 3 * 39900 }));
  expect(paid).toMatchObject({ created: true, finance: true });
  expect((await store.get(user, saved.id))?.next_on).toBe("2027-04-30");
});

test("a new price is kept and a repeated payment changes nothing", async () => {
  const saved = await store.save(user, { ...base, name: "Price" });
  if (!saved || saved === "changed") throw new Error("not saved");
  const first = pay(saved.id, 1, { new_amount: 49900 });
  await store.pay(user, first);
  const again = await store.pay(user, first);
  expect(again).toMatchObject({ created: false });
  const row = await store.get(user, saved.id);
  expect(row?.amount).toBe(49900);
  expect(row?.revision).toBe(2);
});

test("a stale revision is refused", async () => {
  const saved = await store.save(user, { ...base, name: "Stale" });
  if (!saved || saved === "changed") throw new Error("not saved");
  expect(await store.pay(user, pay(saved.id, 7))).toBe("changed");
});

test("a daily top-up adds to what is left and a deleted subscription takes its payments", async () => {
  const saved = await store.save(user, {
    ...base,
    name: "Daily",
    interval_months: -1,
    amount: 1000,
    balance: 5000,
    next_on: "2027-01-01",
  });
  if (!saved || saved === "changed") throw new Error("not saved");
  await store.pay(user, pay(saved.id, 1, { amount: 4000, paid_on: "2027-01-03" }));
  expect((await store.get(user, saved.id))?.balance).toBe(7000);
  const removed = await store.removeSubscription(user, saved.id);
  expect(removed?.paymentIds).toHaveLength(1);
  expect(await store.get(user, saved.id)).toBeUndefined();
});

test("one payment can be deleted", async () => {
  const saved = await store.save(user, { ...base, name: "Gone" });
  if (!saved || saved === "changed") throw new Error("not saved");
  const input = pay(saved.id, 1);
  await store.pay(user, input);
  expect(await store.removePayment(user, input.id)).toBe(true);
  expect(await store.removePayment(user, input.id)).toBe(false);
});
