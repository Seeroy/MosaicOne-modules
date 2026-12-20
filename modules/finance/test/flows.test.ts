import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { budgetScreen } from "../src/backend/actions/budgets.ts";
import { afterEvent } from "../src/backend/actions/changed.ts";
import { importList, previewImport } from "../src/backend/actions/import.ts";
import { commitReceipt, evaluateReceipt } from "../src/backend/actions/offer.ts";
import { operationList } from "../src/backend/actions/overview.ts";
import { readPhrase } from "../src/backend/actions/phrase.ts";
import { draftOfPhoto, draftOfQr } from "../src/backend/actions/receipt.ts";
import { createStores } from "../src/backend/stores/index.ts";
import { PreviewSchema } from "../src/shared/contract.ts";
import { ReceiptDraft } from "../src/shared/input.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { idOf, type World, world } from "./support/setup.ts";

let database: Database;

beforeAll(async () => {
  database = await startDatabase();
}, 120_000);

afterAll(async () => {
  await database.stop();
});

const listed = async (w: World) => (await operationList(w.services, w.owner, {})).operations;
const QR = "t=20261202T1845&s=349.90&fn=9999078900000000&i=12345&fp=123456789&n=1";

describe("budgets", () => {
  test("warn once at 80% and once at 100%, under one key", async () => {
    const w = world(database);
    await w.call("finance.save_budget", { category: "Кафе и рестораны", amount: 1000 });
    await w.call("finance.add", { amount: 500, merchant: "кофе" });
    expect(w.notified).toHaveLength(0);
    const answer = await w.call("finance.add", { amount: 350, merchant: "обед" });
    expect(answer).toHaveProperty("budgetWarnings");
    await w.call("finance.add", { amount: 10, merchant: "кофе" });
    expect(w.notified).toHaveLength(1);
    await w.call("finance.add", { amount: 200, merchant: "ужин" });
    expect(w.notified).toHaveLength(2);
    expect(w.notified[1]?.key).toBe(w.notified[0]?.key);
    expect(w.notified[1]?.title).toContain("исчерпан");
    const { budgets } = await budgetScreen(w.services, w.owner);
    expect(budgets[0]).toMatchObject({ spent: 106_000, percent: 106, level: "over" });
  });

  test("a total budget counts everything but transfers and is set once", async () => {
    const w = world(database);
    const first = idOf(await w.call("finance.save_budget", { amount: 1000 }));
    const second = idOf(await w.call("finance.save_budget", { amount: 2000 }));
    expect(second).toBe(first);
    await w.call("finance.add", { amount: 100 });
    await w.undo("finance.save_budget", { amount: 2000 });
    const { budgets } = await budgetScreen(w.services, w.owner);
    expect(budgets).toHaveLength(1);
    expect(budgets[0]).toMatchObject({ limit: 100_000, spent: 10_000, categoryId: null });
    await w.call("finance.remove_budget", { id: first });
    expect((await budgetScreen(w.services, w.owner)).budgets).toEqual([]);
  });
});

describe("a receipt", () => {
  test("its code becomes a draft, saved once", async () => {
    const w = world(database);
    await w.call("finance.save_budget", { amount: 100 });
    const answer = await w.call("finance.receipt", { qr: QR, merchant: "Acme Market" });
    expect(answer).toMatchObject({ recorded: false });
    expect(await listed(w)).toEqual([]);
    const payload = ReceiptDraft.parse(w.drafts[0]?.payload);
    expect(payload).toMatchObject({ amount: 349.9, date: "2026-12-02", time: "18:45" });
    expect(await evaluateReceipt(w.services, w.owner, payload)).toEqual({});
    const stores = createStores(w.hub.db());
    const saved = await commitReceipt(w.services, w.owner, payload, stores);
    const again = await commitReceipt(w.services, w.owner, payload, stores);
    expect(again).toMatchObject({ id: saved.id, updated: true });
    expect((await listed(w))[0]).toMatchObject({ source: "receipt", amount: 34_990 });
    expect((await evaluateReceipt(w.services, w.owner, payload)).duplicateOf).toBe(saved.id);
    await afterEvent(w.services, w.owner.userId);
    expect(w.notified).toHaveLength(1);
    await expect(w.call("finance.add", { qr: QR })).rejects.toThrow("FINANCE_RECEIPT_RECORDED");
    await expect(w.call("finance.receipt", { qr: QR })).rejects.toThrow("FINANCE_RECEIPT_RECORDED");
    expect((await draftOfQr(w.services, w.owner, QR)).sameReceipt).toBe(saved.id);
  });

  test("a day ahead is refused before a draft is made", async () => {
    const w = world(database);
    await expect(w.call("finance.receipt", { amount: 10, date: "2026-12-04" })).rejects.toThrow(
      "FINANCE_BAD_DATE",
    );
    expect(w.drafts).toEqual([]);
  });

  test("a photo is read by the vision model and writes nothing", async () => {
    const w = world(database);
    const photo = { mime: "image/jpeg" as const, data: "aGVsbG8=" };
    await expect(draftOfPhoto(w.services, w.owner, photo)).rejects.toThrow(
      "FINANCE_MODEL_UNAVAILABLE",
    );
    w.outside.model = "this is no receipt";
    await expect(draftOfPhoto(w.services, w.owner, photo)).rejects.toThrow(
      "FINANCE_PHOTO_UNREADABLE",
    );
    w.outside.model =
      '```json\n{"amount": "412,50", "date": "2030-01-01", "merchant": "Acme", "category": "Продукты", "kind": "x"}\n```';
    const { draft } = await draftOfPhoto(w.services, w.owner, photo);
    expect(draft).toMatchObject({ amount: 41_250, date: "2026-12-03", merchant: "Acme" });
    expect(draft.categoryId).not.toBeNull();
    expect(w.asked.at(-1)?.role).toBe("vision");
    expect(await listed(w)).toEqual([]);
  });
});

describe("a phrase of the screen", () => {
  test("is read by rules without a model", async () => {
    const w = world(database);
    const read = await readPhrase(w.services, w.owner, "вчера такси 480");
    expect(read).toMatchObject({ plain: true, draft: { amount: 48_000, date: "2026-12-02" } });
    expect(w.asked).toEqual([]);
  });

  test("a transfer between currencies is left to the form", async () => {
    const w = world(database);
    await w.call("finance.save_account", { name: "Карта" });
    await w.call("finance.save_account", { name: "Вклад", kind: "savings", currency: "USD" });
    const read = await readPhrase(w.services, w.owner, "перевел 5000 с карты на вклад");
    expect(read).toMatchObject({ plain: false, draft: { kind: "transfer", amount: 500_000 } });
  });

  test("goes to the model when the rules are unsure, and says so without one", async () => {
    const w = world(database);
    const words = "два кофе по 150 в кафе у дома";
    await expect(readPhrase(w.services, w.owner, words)).rejects.toThrow("FINANCE_NOT_UNDERSTOOD");
    w.outside.model = '{"amount": 300, "merchant": "кофе"}';
    expect(await readPhrase(w.services, w.owner, words)).toMatchObject({
      plain: false,
      draft: { amount: 30_000, merchant: "кофе" },
    });
  });
});

const file = (lines: string[]) => ({
  fileName: "acme.csv",
  data: Buffer.from(["Дата;Сумма;Описание", ...lines].join("\n")).toString("base64"),
});

describe("a statement", () => {
  const LINES = [
    "01.12.2026;-100;Acme Cafe",
    "02.12.2026;-250;Acme Market",
    "02.12.2026;-250;Acme Market",
  ];

  const preview = async (w: World, accountId: string, lines = LINES) => {
    const read = PreviewSchema.parse(
      await previewImport(w.services, w.owner, { ...file(lines), accountId }),
    );
    if (read.status !== "rows") throw new Error("no rows");
    return read;
  };

  test("is previewed, added once, skipped on a second reading and taken back", async () => {
    const w = world(database);
    await w.call("finance.add", { amount: 100, date: "2026-12-01", merchant: "кофе" });
    const accountId = (await w.services.accounts.list(w.owner.userId))[0]?.id ?? "";
    const first = await preview(w, accountId);
    expect(first.rows.map((row) => row.state)).toEqual(["likely", "new", "new"]);
    expect(await listed(w)).toHaveLength(1);

    const input = { importId: first.importId };
    expect(await w.call("finance.apply_import", input)).toMatchObject({ added: 2 });
    expect(await listed(w)).toHaveLength(3);
    await expect(w.call("finance.apply_import", input)).rejects.toThrow("FINANCE_IMPORT_GONE");

    const second = await preview(w, accountId);
    expect(second.rows.map((row) => row.state)).toEqual(["likely", "same", "same"]);
    await expect(w.call("finance.apply_import", { importId: second.importId })).rejects.toThrow(
      "FINANCE_NOTHING_TO_IMPORT",
    );

    await w.undo("finance.apply_import", input);
    expect(await listed(w)).toHaveLength(1);
    await w.call("finance.apply_import", { ...input, include: [0, 1], categories: { "1": null } });
    expect(await listed(w)).toHaveLength(3);
    expect((await importList(w.services, w.owner))[0]).toMatchObject({
      added: 2,
      day: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    });
    expect(await w.call("finance.revert_import", input)).toEqual({ removed: 2 });
    expect(await listed(w)).toHaveLength(1);
  });

  test("of another owner cannot be added", async () => {
    const w = world(database);
    const other = world(database);
    await w.call("finance.save_account", { name: "Карта" });
    const accountId = (await w.services.accounts.list(w.owner.userId))[0]?.id ?? "";
    const { importId } = await preview(w, accountId);
    await expect(other.call("finance.apply_import", { importId })).rejects.toThrow(
      "FINANCE_IMPORT_GONE",
    );
  });
});
