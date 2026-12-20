import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { HttpResponse, Translate } from "@mosaic/sdk";
import type { z } from "zod";
import { financeBrief } from "../src/backend/brief.ts";
import { financeCommands } from "../src/backend/commands.ts";
import { financeCounter } from "../src/backend/counter.ts";
import { financeDataExport } from "../src/backend/data-export.ts";
import { receiptCard } from "../src/backend/entity.ts";
import { linkableOperations } from "../src/backend/linkable.ts";
import { financeRoutes } from "../src/backend/routes/routes.ts";
import { financeSearch } from "../src/backend/search.ts";
import { financeViews } from "../src/backend/views.ts";
import {
  BookSchema,
  BudgetsSchema,
  ImportListSchema,
  OperationDetailSchema,
  OperationListSchema,
  OverviewSchema,
  PhraseReadSchema,
  ReceiptReadSchema,
} from "../src/shared/contract.ts";
import { ReceiptDraft } from "../src/shared/input.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { idOf, TODAY, type World, world } from "./support/setup.ts";

let database: Database;
let hub: World;
let coffee: string;

const QR = "t=20261202T1845&s=349.90&fn=9999078900000000&i=12345&fp=123456789&n=1";
const t: Translate = (key) => key;

beforeAll(async () => {
  database = await startDatabase();
  hub = world(database);
  await hub.call("finance.save_budget", { category: "Кафе и рестораны", amount: 200 });
  coffee = idOf(await hub.call("finance.add", { amount: 250, merchant: "кофе" }));
  await hub.call("finance.add", { amount: 90_000, merchant: "зарплата", kind: "income" });
  await hub.call("finance.add", { amount: 480, merchant: "такси", date: "2026-12-02" });
}, 120_000);

afterAll(async () => {
  await database.stop();
});

const ask = async (
  method: "GET" | "POST",
  path: string,
  input: Record<string, string> = {},
  owner = hub.owner,
): Promise<HttpResponse> => {
  const route = financeRoutes(hub.services).find(
    (item) => item.method === method && item.path === path,
  );
  if (!route) throw new Error(`no route ${method} ${path}`);
  return route.handler({
    method,
    path,
    query: method === "GET" ? input : {},
    body: method === "GET" ? undefined : input,
    userId: owner.userId,
    locale: owner.locale,
    timeZone: owner.timeZone,
  });
};

const read = async <Schema extends z.ZodType>(
  schema: Schema,
  answer: Promise<HttpResponse>,
): Promise<z.output<Schema>> => {
  const { status, body } = await answer;
  expect(status).toBe(200);
  // what leaves the hub is JSON, so the schema has to take it after the round trip
  return schema.parse(JSON.parse(JSON.stringify(body)));
};

describe("the routes of the screens", () => {
  test("answer in the shape the screens expect", async () => {
    const book = await read(BookSchema, ask("GET", "/book"));
    expect(book.accounts).toHaveLength(1);
    const month = await read(OverviewSchema, ask("GET", "/overview"));
    expect(month).toMatchObject({ expense: 73_000, income: 9_000_000 });
    const list = await read(OperationListSchema, ask("GET", "/operations", { q: "кофе" }));
    expect(list.total).toBe(1);
    const one = await read(OperationDetailSchema, ask("GET", "/operation", { id: coffee }));
    expect(one.operation.merchant).toBe("кофе");
    const budgets = await read(BudgetsSchema, ask("GET", "/budgets"));
    expect(budgets.budgets[0]?.level).toBe("over");
    expect((await read(ImportListSchema, ask("GET", "/imports"))).imports).toEqual([]);
    const phrase = await read(PhraseReadSchema, ask("POST", "/phrase", { text: "обед 350" }));
    expect(phrase.plain).toBe(true);
    const receipt = await read(ReceiptReadSchema, ask("POST", "/receipt/qr", { qr: QR }));
    expect(receipt.draft.amount).toBe(34_990);
  });

  test("refuse bad input and name their errors", async () => {
    expect((await ask("GET", "/operations", { month: "soon" })).status).toBe(400);
    expect(await ask("POST", "/receipt/qr", { qr: "https://acme.test/receipt" })).toEqual({
      status: 422,
      body: { code: "FINANCE_BAD_QR" },
    });
  });

  test("never show what belongs to someone else", async () => {
    const stranger = { ...hub.owner, userId: crypto.randomUUID() };
    expect((await ask("GET", "/operation", { id: coffee }, stranger)).status).toBe(404);
    const list = await read(OperationListSchema, ask("GET", "/operations", {}, stranger));
    expect(list.total).toBe(0);
  });
});

describe("what the hub asks the module", () => {
  test("every view renders for an owner with and without records", async () => {
    const stranger = { ...hub.owner, userId: crypto.randomUUID() };
    for (const view of financeViews(hub.services)) {
      for (const ctx of [hub.owner, stranger]) {
        const node = view.render(await view.load({ params: {}, ctx }), t);
        expect(node.type).toBe("card");
      }
    }
  });

  test("the card of a receipt draft shows the sum", async () => {
    const view = receiptCard();
    const params = ReceiptDraft.parse({ amount: 349.9, currency: "RUB", date: "2026-12-02" });
    const node = view.render(await view.load({ params, ctx: hub.owner }), t);
    expect(String(node["title"]).replace(/\s/g, " ")).toBe("349,90 ₽");
  });

  test("the brief tells of yesterday in the morning and stays silent without spending", async () => {
    const brief = financeBrief(hub.services);
    const who = { ...hub.owner, date: TODAY };
    const [section] = await brief({ ...who, edition: "morning" });
    expect(section?.lines.join("\n")).toContain("Вчера потрачено");
    expect(await brief({ ...who, edition: "morning", userId: crypto.randomUUID() })).toEqual([]);
  });

  test("the counter counts used up budgets", async () => {
    const counter = financeCounter(hub.services);
    expect(await counter({ ...hub.owner, date: TODAY })).toBe(1);
  });

  test("the bot commands name a tool or answer with words", async () => {
    const commands = financeCommands(hub.services);
    const run = async (name: string, args: string) => {
      const command = commands.find((item) => item.name === name);
      if (!command) throw new Error(`no command ${name}`);
      return command.run({ args, ctx: hub.owner });
    };
    expect(await run("add", "кофе 250")).toMatchObject({
      tool: "finance.add",
      input: { amount: 250 },
    });
    expect(await run("add", QR)).toEqual({ tool: "finance.add", input: { qr: QR } });
    expect(await run("add", "")).toHaveProperty("reply");
    expect(await run("add", "что-то непонятное")).toHaveProperty("reply");
    expect(await run("add", "кофе 999999999999999")).toHaveProperty("reply");
    expect(await run("month", "")).toHaveProperty("reply");
    expect(await run("balance", "")).toHaveProperty("reply");
  });

  test("search and links find an operation of its owner only", async () => {
    const [found] = await financeSearch(hub.services).search({
      ...hub.owner,
      query: "такси",
      limit: 5,
    });
    expect(found?.path).toStartWith("/m/finance/operations/");
    const linkable = linkableOperations(hub.services);
    const who = { ...hub.owner, ids: [coffee, "not-an-id"] };
    expect(await linkable.resolve(who)).toHaveLength(1);
    expect(await linkable.resolve({ ...who, userId: crypto.randomUUID() })).toEqual([]);
    expect(await linkable.search({ ...hub.owner, query: "", limit: 2 })).toHaveLength(2);
  });

  test("the export holds the journal as data and as a table", async () => {
    const exported = await financeDataExport(hub.services)(hub.owner);
    const table = exported.files?.[0];
    expect(table?.path).toBe("operations.csv");
    expect(String(table?.content)).toContain("кофе");
  });
});
