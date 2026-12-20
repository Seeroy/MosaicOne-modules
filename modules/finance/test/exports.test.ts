import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { ExportCallContext } from "@mosaic/sdk";
import { financeExports } from "../src/backend/exports.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { TODAY, type World, world } from "./support/setup.ts";

let database: Database;

beforeAll(async () => {
  database = await startDatabase();
}, 120_000);

afterAll(async () => {
  await database.stop();
});

const caller = (hub: World): ExportCallContext => ({
  userId: hub.owner.userId,
  locale: "ru",
  timeZone: "Europe/Moscow",
  caller: "mosaic.billing",
});

const PAYMENT = {
  key: "payment-1",
  amount: 199,
  currency: "RUB",
  date: TODAY,
  merchant: "Acme TV",
};

describe("an expense another package asks for", () => {
  test("is written once however often it is asked, and taken back by the same key", async () => {
    const hub = world(database);
    const exports = financeExports(hub.services);
    const first = await exports["recordExpense"]?.(PAYMENT, caller(hub));
    const second = await exports["recordExpense"]?.(PAYMENT, caller(hub));
    expect(first).toMatchObject({ status: "recorded" });
    expect(second).toMatchObject({ status: "already" });
    expect(await hub.services.operations.count(hub.owner.userId)).toBe(1);

    expect(await exports["removeExpense"]?.({ key: "payment-1" }, caller(hub))).toEqual({
      removed: true,
    });
    expect(await exports["removeExpense"]?.({ key: "payment-1" }, caller(hub))).toEqual({
      removed: false,
    });
    expect(await hub.services.operations.count(hub.owner.userId)).toBe(0);
  });

  test("two calls at once record one expense", async () => {
    const hub = world(database);
    await hub.call("finance.add", { amount: 1, merchant: "first account" });
    const exports = financeExports(hub.services);
    await Promise.all([1, 2].map(() => exports["recordExpense"]?.(PAYMENT, caller(hub))));
    expect(await hub.services.operations.count(hub.owner.userId)).toBe(2);
  });

  test("is skipped where the journal cannot keep it", async () => {
    const hub = world(database);
    await hub.call("finance.add", { amount: 1, merchant: "first account" });
    const exports = financeExports(hub.services);
    expect(await exports["recordExpense"]?.({ ...PAYMENT, currency: "XXX" }, caller(hub))).toEqual({
      status: "skipped",
      reason: "currency",
    });
    expect(await exports["recordExpense"]?.({ ...PAYMENT, currency: "USD" }, caller(hub))).toEqual({
      status: "skipped",
      reason: "account",
    });
  });
});
