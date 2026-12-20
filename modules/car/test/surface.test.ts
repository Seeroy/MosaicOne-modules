import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { carDataExport } from "../src/backend/data-export.ts";
import { draftCards } from "../src/backend/entities/cards.ts";
import { linkableCars, linkableRecords } from "../src/backend/linkable.ts";
import { carSearch } from "../src/backend/search.ts";
import { wordsOf } from "../src/backend/words.ts";
import { CarData, CheckData, GarageData, RecordList, TiresData } from "../src/shared/contract.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { type World, world } from "./support/setup.ts";

const JOURNAL: ReadonlyArray<[tool: string, input: object]> = [
  ["car.add_fuel", { date: "2026-09-01T12:00", odometer: 40_500, liters: 40, pricePerLiter: 60 }],
  ["car.add_fuel", { date: "2026-10-01T12:00", odometer: 41_000, liters: 40, pricePerLiter: 60 }],
  [
    "car.add_repair",
    {
      date: "2026-10-15T12:00",
      odometer: 41_200,
      title: "Замена масла",
      items: [{ kind: "part", name: "Масло 5W40", quantity: 4, unitPrice: 900 }],
    },
  ],
  [
    "car.add_tire_work",
    {
      date: "2026-11-01T12:00",
      odometer: 41_500,
      cost: 3000,
      action: "seasonal_swap",
      season: "winter",
    },
  ],
  ["car.add_expense", { date: "2026-11-05T12:00", cost: 600, category: "wash" }],
  ["car.add_mileage", { date: "2026-11-20T12:00", odometer: 42_000 }],
];

let database: Database;
let hub: World;
beforeAll(async () => {
  database = await startDatabase();
  hub = world(database);
  await hub.call("car.save_car", { name: "Acme Roadster", tankLiters: 50, odometer: 40_000 });
  await hub.save();
  for (const [tool, input] of JOURNAL) {
    await hub.call(tool, input);
    await hub.save();
  }
}, 120_000);
afterAll(() => database.stop());

const get = async (path: string, query: Record<string, string> = {}) => {
  const answer = await hub.request("GET", path, query);
  expect(answer.status).toBe(200);
  return answer.body;
};

describe("what the screens read", () => {
  test("every answer fits its contract", async () => {
    const [car] = GarageData.parse(await get("/garage")).cars;
    const id = car?.id ?? "";
    expect(CarData.parse(await get("/car", { id })).summary.odometer).toBe(42_000);
    const records = RecordList.parse(await get("/records", { type: "fuel", shown: "1" }));
    expect(records).toMatchObject({ total: 2, cost: 4800 });
    expect(records.entries).toHaveLength(1);
    expect(RecordList.parse(await get("/records", { q: "5w40" })).total).toBe(1);
    expect(TiresData.parse(await get("/tires")).sets).toEqual([]);
  });

  test("a form is warned of a twin before it saves", async () => {
    const record = {
      type: "fuel",
      date: "2026-10-01T12:00",
      odometer: 41_000,
      liters: 40,
      cost: 2400,
    };
    const answer = await hub.request("POST", "/record/check", { record });
    expect(CheckData.parse(answer.body).duplicate).not.toBeNull();
  });
});

describe("the module outside its screens", () => {
  test("a card of a draft shows money and litres", async () => {
    const view = draftCards(hub.services).find((item) => item.id === "car.fuel-card");
    const params = view?.params.parse({ odometer: 42_100, liters: 40, pricePerLiter: 60 });
    const data = await view?.load({ params, ctx: hub.owner });
    const node = JSON.stringify(view?.render(data, wordsOf("ru")));
    expect(node).toContain("40 л");
    expect(node).toContain("2");
    expect(draftCards(hub.services)).toHaveLength(9);
  });

  test("search and links find records and cars", async () => {
    const { userId, locale, timeZone } = hub.owner;
    const hits = await carSearch(hub.services).search({ userId, query: "масло", limit: 5 });
    expect(hits[0]?.path).toStartWith("/m/car/records/");
    const cars = await linkableCars(hub.services).search({
      userId,
      locale,
      timeZone,
      query: "road",
      limit: 5,
    });
    expect(cars).toMatchObject([{ title: "Acme Roadster" }]);
    const found = await linkableRecords(hub.services).resolve({
      userId,
      locale,
      timeZone,
      ids: [hits[0]?.id ?? "", "nonsense"],
    });
    expect(found).toHaveLength(1);
  });

  test("search speaks the currency and the language of the owner", async () => {
    const english = world(database);
    english.owner.locale = "en";
    await english.call("car.save_car", { name: "Acme Wagon", currency: "EUR" });
    await english.save();
    await english.call("car.add_expense", { category: "wash", cost: 20, title: "Wash" });
    await english.save();
    const body = { name: "Acme Wagon", car: "Acme Wagon" };
    expect((await english.request("POST", "/car", body)).status).toBe(200);
    const { userId } = english.owner;
    const [hit] = await carSearch(english.services).search({ userId, query: "wash", limit: 5 });
    expect(hit?.title).toContain("€");
    expect(hit?.title).not.toContain("₽");
  });

  test("the export carries the garage and a table of every journal", async () => {
    const exported = await carDataExport(hub.services)(hub.owner);
    expect(exported.files?.[0]?.path).toBe("journal-1.csv");
    expect(String(exported.files?.[0]?.content).split("\r\n").length).toBeGreaterThan(6);
    expect(JSON.stringify(exported.data)).toContain("Acme Roadster");
  });
});
