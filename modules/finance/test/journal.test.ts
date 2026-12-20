import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { z } from "zod";
import { bookScreen } from "../src/backend/actions/accounts.ts";
import { operationList, overview } from "../src/backend/actions/overview.ts";
import { RATES_URL } from "../src/backend/actions/rates.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { idOf, TODAY, type World, world } from "./support/setup.ts";

let database: Database;

beforeAll(async () => {
  database = await startDatabase();
}, 120_000);

afterAll(async () => {
  await database.stop();
});

const book = (w: World) => bookScreen(w.services, w.owner);
const balanceOf = async (w: World, name: string) =>
  (await book(w)).accounts.find((item) => item.name === name)?.balance;
const listed = async (w: World) => (await operationList(w.services, w.owner, {})).operations;

describe("the journal", () => {
  test("a first expense makes an account, a category is chosen, undo takes both back", async () => {
    const w = world(database);
    const input = { amount: 250, merchant: "кофе" };
    const answer = await w.call("finance.add", input);
    expect(answer).toMatchObject({
      kind: "expense",
      date: TODAY,
      amount: 250,
      currency: "RUB",
      account: "Основной счёт",
      category: "Кафе и рестораны",
    });
    expect(await balanceOf(w, "Основной счёт")).toBe(-25_000);
    expect(w.published).toContain("finance.changed");
    expect(await w.undo("finance.add", input)).toEqual({ restored: true });
    expect((await book(w)).accounts).toEqual([]);
    expect(await listed(w)).toEqual([]);
    expect(w.fetched).toEqual([]);
  });

  test("the same call twice is taken back one at a time", async () => {
    const w = world(database);
    await w.call("finance.add", { amount: 100 });
    await w.call("finance.add", { amount: 100 });
    await w.undo("finance.add", { amount: 100 });
    expect(await listed(w)).toHaveLength(1);
  });

  test("a transfer moves money between accounts and is neither spent nor earned", async () => {
    const w = world(database);
    await w.call("finance.save_account", { name: "Карта", openingBalance: 10_000 });
    await w.call("finance.save_account", { name: "Наличные", kind: "cash" });
    await w.call("finance.transfer", { amount: 3000, from: "Карта", to: "налом" });
    expect(await balanceOf(w, "Карта")).toBe(700_000);
    expect(await balanceOf(w, "Наличные")).toBe(300_000);
    expect(await overview(w.services, w.owner)).toMatchObject({ expense: 0, income: 0 });
    await expect(
      w.call("finance.transfer", { amount: 1, from: "Карта", to: "Карта" }),
    ).rejects.toThrow("FINANCE_SAME_ACCOUNT");
  });

  test("another currency is kept apart and added up by the rate of the Bank of Russia", async () => {
    const w = world(database);
    await w.call("finance.save_account", { name: "Карта", openingBalance: 1000 });
    await w.call("finance.save_account", { name: "Dollar", currency: "USD", openingBalance: 100 });
    await w.call("finance.add", { amount: 10, currency: "USD", merchant: "hosting" });
    await expect(
      w.call("finance.transfer", { amount: 800, from: "Карта", to: "Dollar" }),
    ).rejects.toThrow("FINANCE_TO_AMOUNT_NEEDED");
    await w.call("finance.transfer", { amount: 800, from: "Карта", to: "Dollar", toAmount: 10 });
    const held = await book(w);
    expect(held.total).toBe(20_000 + 800_000);
    expect((await overview(w.services, w.owner)).expense).toBe(80_000);
    expect(new Set(w.fetched)).toEqual(new Set([RATES_URL]));
    expect(w.fetched).toHaveLength(1);
    await expect(w.call("finance.add", { amount: 1, currency: "EUR" })).rejects.toThrow(
      "FINANCE_CURRENCY_MISMATCH",
    );
  });

  test("without a rate the sum is shown apart rather than guessed", async () => {
    const w = world(database);
    w.outside.rates = false;
    await w.call("finance.save_account", { name: "Dollar", currency: "USD" });
    await w.call("finance.add", { amount: 10 });
    expect(await overview(w.services, w.owner)).toMatchObject({
      expense: 0,
      unconverted: [{ currency: "USD", amount: 1000 }],
    });
  });

  test("a change keeps to the rules of a transfer", async () => {
    const w = world(database);
    await w.call("finance.save_account", { name: "Карта" });
    await w.call("finance.save_account", { name: "Наличные", kind: "cash" });
    const input = { amount: 10, from: "Карта", to: "Наличные" };
    const id = idOf(await w.call("finance.transfer", input));
    await expect(w.call("finance.change", { id, account: "Наличные" })).rejects.toThrow(
      "FINANCE_SAME_ACCOUNT",
    );
  });

  test("undo of an edit leaves the default account where it was moved since", async () => {
    const w = world(database);
    const card = idOf(await w.call("finance.save_account", { name: "Карта" }));
    const cash = idOf(await w.call("finance.save_account", { name: "Наличные", kind: "cash" }));
    const rename = { id: cash, name: "Кошелёк" };
    await w.call("finance.save_account", rename);
    const third = idOf(await w.call("finance.save_account", { name: "Вклад", isDefault: true }));
    await w.undo("finance.save_account", rename);
    const usual = (await book(w)).accounts.filter((item) => item.isDefault);
    expect(usual.map((item) => item.id)).toEqual([third]);
    expect(card).not.toBe(third);
  });

  test("the card of a change shows the sum in the currency of the new account", async () => {
    const w = world(database);
    await w.call("finance.save_account", { name: "Карта" });
    await w.call("finance.save_account", { name: "Dollar", currency: "USD" });
    const id = idOf(await w.call("finance.add", { amount: 10 }));
    const input = { id, account: "Dollar", amount: 5 };
    expect(await w.summary("finance.change", input)).toContain("$");
  });

  test("a change can teach a rule, and undo forgets it", async () => {
    const w = world(database);
    const id = idOf(await w.call("finance.add", { amount: 500, merchant: "Acme Club" }));
    const input = { id, category: "Развлечения", remember: true };
    expect(await w.call("finance.change", input)).toMatchObject({ category: "Развлечения" });
    expect(await w.call("finance.add", { amount: 1, merchant: "ACME CLUB" })).toMatchObject({
      category: "Развлечения",
    });
    await w.undo("finance.change", input);
    expect((await book(w)).rules).toEqual([]);
    expect((await listed(w)).find((item) => item.id === id)?.categoryId).toBeNull();
  });

  test("a rule files the old operations that have no category", async () => {
    const w = world(database);
    await w.call("finance.add", { amount: 5, merchant: "Acme Zeta" });
    const input = { pattern: "acme zeta", category: "Дом", applyToUncategorized: true };
    expect(await w.call("finance.save_rule", input)).toMatchObject({ filed: 1 });
    expect((await listed(w))[0]?.categoryName).toBe("Дом");
    await w.undo("finance.save_rule", input);
    expect((await listed(w))[0]?.categoryName).toBeNull();
  });

  test("a day ahead, an unknown name and a foreign id are refused", async () => {
    const w = world(database);
    const other = world(database);
    const id = idOf(await other.call("finance.add", { amount: 5 }));
    await expect(w.call("finance.add", { amount: 5, date: "2026-12-04" })).rejects.toThrow(
      "FINANCE_BAD_DATE",
    );
    await w.call("finance.add", { amount: 5 });
    await expect(w.call("finance.add", { amount: 5, account: "нет такого" })).rejects.toThrow(
      "FINANCE_UNKNOWN_ACCOUNT",
    );
    await expect(w.call("finance.change", { id, amount: 1 })).rejects.toThrow("FINANCE_NOT_FOUND");
    await expect(w.call("finance.remove", { id })).rejects.toThrow("FINANCE_NOT_FOUND");
    await expect(w.call("finance.add", { amount: 0.001 })).rejects.toThrow("FINANCE_BAD_AMOUNT");
  });

  test("an account with operations stays, its currency too", async () => {
    const w = world(database);
    await w.call("finance.add", { amount: 5 });
    const [account] = (await book(w)).accounts;
    await expect(w.call("finance.remove_account", { id: account?.id })).rejects.toThrow(
      "FINANCE_ACCOUNT_IN_USE",
    );
    await expect(
      w.call("finance.save_account", { id: account?.id, currency: "USD" }),
    ).rejects.toThrow("FINANCE_ACCOUNT_IN_USE");
    await expect(w.call("finance.save_account", { name: "основной счёт" })).rejects.toThrow(
      "FINANCE_NAME_TAKEN",
    );
  });

  test("a removal shows its card first", async () => {
    const w = world(database);
    const id = idOf(await w.call("finance.add", { amount: 99.9, merchant: "Acme" }));
    expect(await w.preview("finance.remove", { id })).toMatchObject({ kind: "properties" });
    expect(await w.summary("finance.remove", { id })).toContain("Acme");
    await w.call("finance.remove", { id });
    expect(await listed(w)).toEqual([]);
  });

  test("categories: a new one, a taken name, and a removal that keeps the operations", async () => {
    const w = world(database);
    const input = { name: "Питомцы", kind: "expense", icon: "pet" };
    const id = idOf(await w.call("finance.save_category", input));
    await expect(w.call("finance.save_category", input)).rejects.toThrow("FINANCE_NAME_TAKEN");
    await expect(
      w.call("finance.save_category", { name: "Транспорт", kind: "expense" }),
    ).rejects.toThrow("FINANCE_NAME_TAKEN");
    await w.call("finance.save_category", { name: "Кафе", kind: "expense" });
    await w.call("finance.add", { amount: 5, category: "питомцы" });
    await w.call("finance.remove_category", { id });
    expect((await listed(w))[0]?.categoryId).toBeNull();
  });

  test("the model reads the month and finds operations", async () => {
    const w = world(database);
    await w.call("finance.add", { amount: 300, merchant: "такси", date: "2026-12-01" });
    await w.call("finance.add", { amount: 1000, kind: "income", merchant: "возврат" });
    await w.call("finance.add", { amount: 700, merchant: "такси", date: "2026-11-20" });
    expect(await w.call("finance.overview", {})).toMatchObject({ month: "2026-12" });
    const found = z
      .object({ found: z.number(), expense: z.string() })
      .parse(await w.call("finance.operations", { query: "такси" }));
    expect(found.found).toBe(2);
    expect(found.expense.replace(/\s/g, " ")).toBe("1 000 ₽");
    expect(await w.call("finance.accounts", {})).toHaveProperty("accounts");
    expect(await w.call("finance.categories", {})).toHaveProperty("rules");
  });
});
