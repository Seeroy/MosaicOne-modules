import { describe, expect, test } from "bun:test";
import { accountFor } from "../src/domain/accounts.ts";
import { BUILTIN } from "../src/domain/categories.ts";
import type { Account, Category } from "../src/domain/model.ts";
import { parsePhrase } from "../src/domain/phrase/parse.ts";
import { convert, readRates } from "../src/domain/rates.ts";
import { readFiscalQr } from "../src/domain/receipt-qr.ts";
import { guessCategory } from "../src/domain/rules.ts";
import { warningOf } from "../src/domain/budgets.ts";
import { formatMoney, minorOfAmount, minorOfDecimal, minorOfTyped } from "../src/shared/money.ts";
import { SHEET } from "./support/fake-hub.ts";

const TODAY = "2026-12-03";

const account = (name: string, patch: Partial<Account> = {}): Account => ({
  id: crypto.randomUUID(),
  name,
  kind: "card",
  currency: "RUB",
  opening: 0,
  isDefault: false,
  archived: false,
  ...patch,
});

const CARD = account("Основная карта", { isDefault: true });
const CASH = account("Наличные", { kind: "cash" });
const SAVINGS = account("Копилка", { kind: "savings" });
const ACCOUNTS = [CARD, CASH, SAVINGS];

const CATEGORIES: Category[] = BUILTIN.map((item) => ({
  id: item.key,
  kind: item.kind,
  builtin: item.key,
  name: null,
  icon: item.icon,
  archived: false,
}));

const parse = (text: string) => parsePhrase(text, { today: TODAY, accounts: ACCOUNTS });

describe("money is whole minor units", () => {
  test("a decimal becomes kopecks without binary fractions", () => {
    expect(minorOfDecimal("1250.5", "RUB")).toBe(125_050);
    expect(minorOfAmount(0.29, "RUB")).toBe(29);
    expect(minorOfAmount(1.005, "RUB")).toBeNull();
    expect(minorOfDecimal("100", "JPY")).toBe(100);
    expect(minorOfDecimal("100.5", "JPY")).toBeNull();
    expect(minorOfDecimal("1e3", "RUB")).toBeNull();
    expect(minorOfTyped("1 234,50", "RUB")).toBe(123_450);
  });

  test("it is written the way the language writes it", () => {
    expect(formatMoney(125_050, "RUB", "ru-RU").replace(/\s/g, " ")).toBe("1 250,50 ₽");
    expect(formatMoney(-100_000, "USD", "en-US").replace(/\s/g, " ")).toBe("−1,000 $");
  });

  test("rates of the Bank of Russia convert through the rouble", () => {
    const rates = readRates(SHEET);
    expect(rates?.day).toBe(TODAY);
    expect(convert(1_000, "USD", "RUB", rates)).toBe(80_000);
    expect(convert(100_000, "KZT", "RUB", rates)).toBe(16_000);
    expect(convert(80_000, "RUB", "USD", rates)).toBe(1_000);
    expect(convert(100, "EUR", "RUB", rates)).toBeNull();
    expect(readRates("<html></html>")).toBeNull();
  });
});

describe("a phrase read without a model", () => {
  test.each([
    ["кофе 250", { kind: "expense", decimal: "250", merchant: "кофе", date: TODAY }],
    ["250 кофе", { decimal: "250", merchant: "кофе" }],
    ["вчера такси 480,50", { decimal: "480.50", merchant: "такси", date: "2026-12-02" }],
    ["потратил 1 200 на продукты", { decimal: "1200", merchant: "продукты" }],
    ["ноутбук 85к", { decimal: "85000", merchant: "ноутбук" }],
    ["аренда 45 тыс", { decimal: "45000", merchant: "аренда" }],
    ["хостинг $12", { decimal: "12", currency: "USD", merchant: "хостинг" }],
    ["бензин АИ-95 40 л 2600 ₽", { decimal: "2600", currency: "RUB" }],
    ["пришла зарплата 90000", { kind: "income", decimal: "90000" }],
    ["+5000 подарок", { kind: "income", merchant: "подарок" }],
    ["обед 350 наличными", { accountId: CASH.id, merchant: "обед" }],
    ["28 ноября кино 600", { date: "2026-11-28", merchant: "кино" }],
    ["15.12 билеты 900 05.11.2026", undefined],
  ])("%s", (text, expected) => {
    if (expected === undefined) expect(parse(text)).toBeNull();
    else expect(parse(text)).toMatchObject(expected);
  });

  test("a transfer names both ends", () => {
    expect(parse("перевел 5000 с карты в копилку")).toMatchObject({
      kind: "transfer",
      fromId: CARD.id,
      toId: SAVINGS.id,
    });
    expect(parse("снял 3000 наличных")).toMatchObject({ fromId: CARD.id, toId: CASH.id });
    expect(parse("перевел Саше 500")).toBeNull();
    expect(parse("снял квартиру 30000")).toBeNull();
  });

  test("a transfer in another currency than its account is left to the form", () => {
    expect(parse("перевел 100$ с карты в копилку")).toBeNull();
    expect(parse("перевел 100 руб с карты в копилку")).toMatchObject({ kind: "transfer" });
  });

  test("an archived account takes no money", () => {
    const archived = { ...CASH, archived: true };
    const accounts = [CARD, archived];
    expect(parsePhrase("снял 3000 наличных", { today: TODAY, accounts })).toBeNull();
    expect(parsePhrase("обед 350 наличными", { today: TODAY, accounts })).toMatchObject({
      accountId: null,
    });
  });

  test.each([
    "кофе",
    "2 кофе по 250",
    "сколько я потратил за 3 дня?",
    "покажи расходы за 2026",
    "кофе 0",
  ])("not sure about %s", (text) => {
    expect(parse(text)).toBeNull();
  });

  test("a merchant with a preposition keeps it", () => {
    expect(parse("корм на дачу 700")).toMatchObject({ accountId: null, merchant: "корм на дачу" });
  });
});

const guess = (merchant: string, extra: { bank?: string; mcc?: number } = {}) =>
  guessCategory({ kind: "expense", merchant, ...extra }, CATEGORIES, [])?.id ?? null;

test("by a word, a bank category and a code", () => {
  expect(guess("такси до дома")).toBe("transport");
  expect(guess("игры на вечер")).toBe("fun");
  expect(guess("ACME 123", { bank: "Супермаркеты" })).toBe("groceries");
  expect(guess("ACME 123", { mcc: 5812 })).toBe("cafe");
  expect(guess("ACME 123")).toBeNull();
});

describe("categories and accounts are chosen by rules", () => {
  test("a rule of the owner wins", () => {
    const rules = [{ id: "1", pattern: "acme taxi club", categoryId: "fun" }];
    const found = guessCategory({ kind: "expense", merchant: "ACME Taxi Club" }, CATEGORIES, rules);
    expect(found?.id).toBe("fun");
  });

  test("a longer rule of the other direction does not hide one that fits", () => {
    const rules = [
      { id: "1", pattern: "acme", categoryId: "side" },
      { id: "2", pattern: "acme market", categoryId: "groceries" },
    ];
    const found = guessCategory({ kind: "income", merchant: "Acme Market" }, CATEGORIES, rules);
    expect(found?.id).toBe("side");
  });

  test("an id of nobody is not read as words", () => {
    const numbered = account("Карта 7000");
    expect(accountFor([numbered], "0b9f0f2e-0009-7000-8000-000000000001")).toBeUndefined();
    expect(accountFor([numbered], numbered.id)?.id).toBe(numbered.id);
  });

  test("an account is found by its name or kind", () => {
    expect(accountFor(ACCOUNTS, "копилку")?.id).toBe(SAVINGS.id);
    expect(accountFor(ACCOUNTS, "налом")?.id).toBe(CASH.id);
    expect(accountFor(ACCOUNTS, "картой")?.id).toBe(CARD.id);
    expect(accountFor(ACCOUNTS, "такси")).toBeUndefined();
  });
});

describe("the code of a receipt", () => {
  const QR = "t=20261202T1845&s=349.90&fn=9999078900000000&i=12345&fp=123456789&n=1";

  test("gives the sum, the day and a key", () => {
    expect(readFiscalQr(QR)).toEqual({
      kind: "expense",
      amount: 34_990,
      date: "2026-12-02",
      time: "18:45",
      key: "9999078900000000:12345:123456789",
    });
    expect(readFiscalQr(QR.replace("n=1", "n=2"))?.kind).toBe("income");
  });

  test("anything else is no receipt", () => {
    expect(readFiscalQr("https://acme.test/?t=1")).toBeNull();
    expect(readFiscalQr(QR.replace("s=349.90", "s=0"))).toBeNull();
    expect(readFiscalQr(QR.replace("20261202", "20261332"))).toBeNull();
  });
});

describe("budget thresholds", () => {
  test("each is due once, and again after the spending fell back", () => {
    expect(warningOf(85, new Set())).toEqual({ due: [80], stale: [] });
    expect(warningOf(105, new Set([80]))).toEqual({ due: [100], stale: [] });
    expect(warningOf(60, new Set([80, 100]))).toEqual({ due: [], stale: [80, 100] });
  });
});
