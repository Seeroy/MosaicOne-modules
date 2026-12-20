import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { foodBrief } from "../src/backend/brief.ts";
import { foodCommands } from "../src/backend/commands.ts";
import { foodCounter } from "../src/backend/counter.ts";
import type { FoodDb } from "../src/backend/db.ts";
import { linkableFood } from "../src/backend/linkable.ts";
import { mealCard, mealEntity } from "../src/backend/meal-entity.ts";
import { eatenLine } from "../src/backend/present.ts";
import { foodSearch } from "../src/backend/search.ts";
import { foodViews } from "../src/backend/views.ts";
import {
  BarcodeSchema,
  DaySchema,
  OneMealSchema,
  PhotosSchema,
  PhraseSchema,
  ProductsSchema,
  ReportSchema,
} from "../src/shared/contract.ts";
import { MealFieldsSchema } from "../src/shared/input.ts";
import { STALE_READING_MS } from "../src/shared/limits.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { meeting, ZONE } from "./support/fake-hub.ts";
import { day, NOW, TODAY, type World, world } from "./support/setup.ts";

let database: Database;

beforeAll(async () => {
  database = await startDatabase();
}, 120_000);

afterAll(async () => database.stop());

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const CODE = "4600000000008";

const SEEN = JSON.stringify({
  items: [
    { name: "Гречка", grams: 200, kcal: 220, protein: 8, fat: 2, carbs: 42 },
    { name: "Куриная грудка", grams: 150, kcal: 250, protein: 45, fat: 5, carbs: 0 },
  ],
});

const dayOn = async (hub: World, date?: string) =>
  DaySchema.parse(
    (await hub.request("GET", "/day", { query: date === undefined ? {} : { date } })).body,
  );

const photos = async (hub: World) =>
  PhotosSchema.parse((await hub.request("GET", "/photos")).body).photos;

const upload = (hub: World, image: Buffer = PNG) =>
  hub.request("POST", "/photos", {
    body: { images: [image.toString("base64")], hint: "тарелка 26 см" },
  });

const products = async (hub: World, query: Record<string, string> = {}) =>
  ProductsSchema.parse((await hub.request("GET", "/products", { query })).body).products;

const curd = (hub: World, changes: Record<string, unknown> = {}) =>
  hub.call("food.save_product", {
    name: "Творог Acme",
    kcal: 110,
    protein: 18,
    fat: 2,
    carbs: 4,
    portionGrams: 200,
    barcode: CODE,
    ...changes,
  });

describe("the diary without a model", () => {
  test("a line is read, saved, corrected and removed", async () => {
    const hub = world(database);
    const read = PhraseSchema.parse(
      (await hub.request("POST", "/phrase", { body: { text: "гречка 200 г, банан и манты" } }))
        .body,
    );
    expect(read.unknown).toEqual(["манты"]);
    expect(read.meal?.items).toHaveLength(2);
    expect((await dayOn(hub)).meals).toHaveLength(0);
    expect(await hub.request("POST", "/meal", { body: read.meal })).toMatchObject({ status: 200 });
    const [meal] = (await dayOn(hub)).meals;
    expect(meal).toMatchObject({ date: TODAY, time: "20:00", kind: "dinner", source: "manual" });
    expect(meal?.items[0]).toMatchObject({ grams: 200, kcal: 220, estimated: true });
    const id = meal?.id ?? "";
    const fields = MealFieldsSchema.parse({ ...meal, date: day(1) });
    await hub.request("PUT", "/meal", { body: { id, fields } });
    expect((await dayOn(hub, day(1))).meals).toHaveLength(1);
    await hub.request("DELETE", "/meal", { query: { id } });
    const gone = (await hub.request("GET", "/meal", { query: { id } })).body;
    expect(OneMealSchema.parse(gone).meal).toBeNull();
    expect(hub.asked).toHaveLength(0);
    expect(hub.fetched).toHaveLength(0);
  });

  test("a future day and a record of another owner answer with codes", async () => {
    const hub = world(database);
    const other = world(database);
    const items = [{ name: "Acme", kcal: 100 }];
    await hub.call("food.log", { items });
    const [meal] = (await dayOn(hub)).meals;
    expect(await other.request("DELETE", "/meal", { query: { id: meal?.id ?? "" } })).toMatchObject(
      { status: 404, body: { code: "FOOD_NOT_FOUND" } },
    );
    expect(
      await hub.request("POST", "/water", { body: { ml: 250, date: "2027-01-01" } }),
    ).toMatchObject({ body: { code: "FOOD_FUTURE_DAY" } });
    expect((await dayOn(other)).meals).toHaveLength(0);
    await expect(hub.call("food.log", { items: [{ name: "манты" }] })).rejects.toThrow(
      "FOOD_UNKNOWN_ITEM",
    );
  });

  test("the day named apart is not moved once more by a word of the line", async () => {
    const hub = world(database);
    await hub.call("food.log", { date: day(1), text: "вчера банан" });
    expect((await dayOn(hub, day(1))).meals).toHaveLength(1);
    const body = { text: "вчера чашка чая", date: day(3) };
    const read = PhraseSchema.parse((await hub.request("POST", "/phrase", { body })).body);
    expect(read.meal).toMatchObject({ date: day(1), items: [{ name: "Чай без сахара" }] });
    const plain = { text: "банан", date: day(3) };
    const there = PhraseSchema.parse((await hub.request("POST", "/phrase", { body: plain })).body);
    expect(there.meal?.date).toBe(day(3));
  });

  test("a product of another owner is not linked to a meal", async () => {
    const hub = world(database);
    const other = world(database);
    await curd(other);
    const [product] = await products(other);
    const items = [{ name: "Acme", kcal: 100, productId: product?.id }];
    await hub.request("POST", "/meal", { body: { date: TODAY, kind: "lunch", items } });
    expect((await dayOn(hub)).meals[0]?.items[0]).toMatchObject({ kcal: 100, productId: null });
  });

  test("own products are counted by name and outlive in the diary", async () => {
    const hub = world(database);
    await curd(hub);
    await hub.call("food.log", { text: "творог acme и 2 яйца на завтрак" });
    const [meal] = (await dayOn(hub)).meals;
    expect(meal?.kind).toBe("breakfast");
    expect(meal?.time).toBeNull();
    expect(meal?.items[0]).toMatchObject({ grams: 200, kcal: 220, protein: 36, estimated: false });
    const [product] = await products(hub);
    await expect(curd(hub, { name: "Другой" })).rejects.toThrow("FOOD_BARCODE_TAKEN");
    await hub.call("food.remove_product", { productId: product?.id });
    expect((await dayOn(hub)).meals[0]?.items[0]).toMatchObject({ kcal: 220, productId: null });
  });

  test("a recipe is counted from its ingredients, and a change can be undone", async () => {
    const hub = world(database);
    const recipe = {
      name: "Каша Acme",
      ingredients: [{ name: "Хлопья", grams: 100, kcal: 360, protein: 12, fat: 6, carbs: 62 }],
      cookedGrams: 300,
    };
    await hub.call("food.save_product", recipe);
    const [saved] = await products(hub, { filter: "recipe" });
    expect(saved).toMatchObject({ kind: "recipe", kcal: 120 });
    const change = { productId: saved?.id, favorite: true };
    await hub.call("food.save_product", change);
    expect(await products(hub, { filter: "favorite" })).toHaveLength(1);
    await hub.undo("food.save_product", change);
    expect(await products(hub, { filter: "favorite" })).toHaveLength(0);
    await hub.undo("food.save_product", recipe);
    expect(await products(hub)).toHaveLength(0);
  });

  test("writes of the agent are undone", async () => {
    const hub = world(database);
    const log = { items: [{ name: "рис", grams: 100 }] };
    await hub.call("food.log", log);
    const [meal] = (await dayOn(hub)).meals;
    const edit = { itemId: meal?.items[0]?.id, grams: 200 };
    await hub.call("food.edit_item", edit);
    expect((await dayOn(hub)).totals.kcal).toBe(260);
    await hub.undo("food.edit_item", edit);
    expect((await dayOn(hub)).totals.kcal).toBe(130);
    const again = { from: TODAY, kind: "dinner" };
    await hub.call("food.repeat", again);
    expect((await dayOn(hub)).meals).toHaveLength(2);
    await hub.undo("food.repeat", again);
    await hub.request("POST", "/repeat", { body: { from: TODAY, kind: "dinner", date: day(1) } });
    await hub.call("food.log", { ...log, date: day(1), kind: "dinner" });
    const both = { from: day(1), kind: "dinner", date: day(2) };
    await hub.call("food.repeat", both);
    const [byHand] = (await dayOn(hub, day(2))).meals;
    await hub.request("DELETE", "/meal", { query: { id: byHand?.id ?? "" } });
    await hub.undo("food.repeat", both);
    expect((await dayOn(hub, day(2))).meals).toHaveLength(0);
    await hub.call("food.water", { ml: 250 });
    await hub.undo("food.water", { ml: 250 });
    await hub.undo("food.log", log);
    expect(await dayOn(hub)).toMatchObject({ meals: [], water: 0 });
  });
});

describe("goals, training and remarks", () => {
  test("a done workout raises the remainder of the day", async () => {
    const hub = world(database);
    hub.exported.set("mosaic.sport/dayLoad", () => ({
      today: TODAY,
      days: [{ date: TODAY, level: "moderate", planned: { workouts: 0, start: null } }],
    }));
    await hub.call("food.set_goals", { kcal: 2000, protein: 120, trainingBonus: 300 });
    await hub.call("food.log", { items: [{ name: "Acme", kcal: 500, protein: 20 }] });
    const found = await dayOn(hub);
    expect(found.target).toMatchObject({ kcal: 2300, bonus: 300 });
    expect(found.missing).toEqual([]);
    expect(found.advice.map((item) => item.code)).toContain("afterWorkout");
    expect(await hub.call("food.day", {})).toMatchObject({ kcalLeft: 1800 });
    await hub.call("food.log", { items: [{ name: "Acme", kcal: 2000 }] });
    expect(eatenLine(await dayOn(hub), "ru")).toBe("Съедено 2500 из 2300 ккал, сверх цели 200");
    expect(hub.called[0]).toEqual({
      target: "mosaic.sport/dayLoad",
      args: { from: TODAY, to: TODAY },
    });
  });

  test("without the package of sport and a calendar the day still counts and says so", async () => {
    const hub = world(database);
    hub.broken.calendar = true;
    await hub.call("food.set_goals", { kcal: 2000 });
    const found = await dayOn(hub);
    expect(found.missing).toEqual(["sport", "calendar"]);
    expect(found.target).toMatchObject({ kcal: 2000, bonus: 0 });
  });

  test("a busy dinner is seen without the title of the event leaving the calendar", async () => {
    const hub = world(database);
    hub.events.push(meeting("Acme secret", `${TODAY}T20:00`, `${TODAY}T22:00`));
    const found = await dayOn(hub);
    expect(found.advice[0]).toMatchObject({ code: "busyMeal", meal: "dinner" });
    expect(JSON.stringify(found)).not.toContain("secret");
  });

  test("the report averages the days that are over", async () => {
    const hub = world(database);
    await hub.call("food.set_goals", { kcal: 2000 });
    await hub.call("food.log", { date: day(1), items: [{ name: "Acme", kcal: 2000 }] });
    await hub.call("food.log", { date: day(2), items: [{ name: "Acme", kcal: 2600 }] });
    await hub.call("food.log", { items: [{ name: "Acme", kcal: 100 }] });
    const report = ReportSchema.parse((await hub.request("GET", "/report")).body);
    expect(report.days).toHaveLength(7);
    expect(report.averages).toMatchObject({ days: 2, kcal: 2300, within: 1, over: 1 });
    expect(report.days.at(-1)).toMatchObject({ date: TODAY, kcal: 100, verdict: null });
  });
});

describe("photos", () => {
  test("a photo becomes a draft to correct, then a meal", async () => {
    const hub = world(database);
    hub.model.answer = SEEN;
    expect(await upload(hub)).toMatchObject({ status: 202 });
    expect((await photos(hub))[0]?.status).toBe("queued");
    await hub.deliver();
    const [photo] = await photos(hub);
    expect(photo).toMatchObject({ status: "ready", kind: "dinner" });
    expect(photo?.items).toHaveLength(2);
    expect(hub.asked[0]).toMatchObject({ role: "vision" });
    expect(hub.asked[0]?.prompt).toBe(
      "Name the items in Russian.\nThe owner's hint: тарелка 26 см",
    );
    expect(hub.artifacts[0]).toMatchObject({ tags: ["food"], mime: "image/png" });
    expect((await dayOn(hub)).meals).toHaveLength(0);
    expect(await foodCounter(hub.services)({ ...hub.owner, date: TODAY })).toBe(1);
    const meal = MealFieldsSchema.parse({ ...photo, items: photo?.items.slice(0, 1) });
    const accept = { body: { id: photo?.id, meal } };
    expect(await hub.request("POST", "/photos/accept", accept)).toMatchObject({ status: 200 });
    expect(await hub.request("POST", "/photos/accept", accept)).toMatchObject({ status: 404 });
    expect((await dayOn(hub)).meals).toMatchObject([{ source: "photo", totals: { kcal: 220 } }]);
    expect(await photos(hub)).toHaveLength(0);
  });

  test("what cannot be read says why and can be tried again", async () => {
    const hub = world(database);
    expect(await upload(hub, Buffer.from("not a picture"))).toMatchObject({
      body: { code: "FOOD_PICTURE_REFUSED" },
    });
    hub.model.refusal = "AI_NOT_CONFIGURED";
    await upload(hub);
    await hub.deliver();
    const [failed] = await photos(hub);
    expect(failed).toMatchObject({ status: "failed", error: "FOOD_NO_VISION" });
    hub.model.refusal = null;
    hub.model.answer = '{"items":[]}';
    await hub.request("POST", "/photos/retry", { body: { id: failed?.id } });
    await hub.deliver();
    expect((await photos(hub))[0]?.error).toBe("FOOD_NOT_UNDERSTOOD");
  });

  test("a reading that stopped half way is stale and a queue that is down keeps nothing", async () => {
    const hub = world(database);
    await upload(hub);
    const [queued] = await photos(hub);
    await hub.services.photos.claim(hub.owner.userId, queued?.id ?? "", NOW);
    expect(await hub.request("POST", "/photos/retry", { body: { id: queued?.id } })).toMatchObject({
      body: { code: "FOOD_BUSY" },
    });
    await hub.services.photos.requeue(hub.owner.userId, queued?.id ?? "", NOW);
    await hub.services.photos.claim(
      hub.owner.userId,
      queued?.id ?? "",
      new Date(NOW.getTime() - STALE_READING_MS - 1),
    );
    expect((await photos(hub))[0]?.stale).toBe(true);
    hub.broken.queue = true;
    await expect(upload(hub)).rejects.toThrow("the queue is down");
    expect(await photos(hub)).toHaveLength(1);
  });

  test("a draft of the chat is written on confirmation, one waiting per meal", async () => {
    const hub = world(database);
    const items = [{ name: "Суп", grams: 300, kcal: 180, estimated: true }];
    await hub.call("food.propose_meal", { kind: "lunch", items });
    await hub.call("food.propose_meal", { kind: "lunch", items });
    expect(hub.drafts).toHaveLength(2);
    expect(hub.discarded).toHaveLength(1);
    expect((await dayOn(hub)).meals).toHaveLength(0);
    const entity = mealEntity(hub.services);
    const fields = MealFieldsSchema.parse(hub.drafts[1]?.payload);
    await hub.services.ctx
      .db<FoodDb>()
      .transaction()
      .execute((tx) => entity.commit(hub.owner, fields, tx));
    expect((await dayOn(hub)).meals).toMatchObject([{ source: "chat", kind: "lunch" }]);
    const card = mealCard();
    const data = await card.load({ params: fields, ctx: hub.owner });
    expect(card.render(data, (key) => key)).toMatchObject({ type: "card" });
  });
});

describe("the outside", () => {
  test("only the barcode goes out, and only when the catalogue does not know it", async () => {
    const hub = world(database);
    hub.web.set("/api/v2/product/", {
      status: 200,
      body: {
        status: 1,
        product: {
          code: CODE,
          product_name: "Йогурт Acme",
          nutriments: { "energy-kcal_100g": 68 },
        },
      },
    });
    const ask = async () =>
      BarcodeSchema.parse((await hub.request("GET", "/barcode", { query: { code: CODE } })).body);
    expect((await ask()).found).toMatchObject({ name: "Йогурт Acme", kcal: 68 });
    expect(hub.fetched).toHaveLength(1);
    expect(hub.fetched[0]?.url).toStartWith(
      `https://world.openfoodfacts.org/api/v2/product/${CODE}`,
    );
    expect(Object.keys(hub.fetched[0]?.headers ?? {})).toEqual(["accept", "user-agent"]);
    await curd(hub);
    expect((await ask()).own?.name).toBe("Творог Acme");
    expect(hub.fetched).toHaveLength(1);
  });

  test("a search that is off or fails answers with its code", async () => {
    const hub = world(database);
    const search = () => hub.request("GET", "/online", { query: { query: "йогурт" } });
    expect(await search()).toMatchObject({ status: 502, body: { code: "FOOD_SEARCH_FAILED" } });
    hub.settings.set("onlineSearch", false);
    expect(await search()).toMatchObject({ body: { code: "FOOD_SEARCH_OFF" } });
    expect(hub.fetched).toHaveLength(1);
  });
});

describe("the rest of the hub", () => {
  test("views, brief, search, links and commands speak of the records", async () => {
    const hub = world(database);
    await hub.call("food.set_goals", { kcal: 2000, water: 2000 });
    await curd(hub);
    await hub.call("food.log", { text: "творог acme" });
    for (const view of foodViews(hub.services)) {
      const data = await view.load({ params: {}, ctx: hub.owner });
      expect(view.render(data, (key) => key)).toMatchObject({ type: "card" });
    }
    const brief = await foodBrief(hub.services)({
      ...hub.owner,
      edition: "evening",
      date: TODAY,
    });
    expect(brief[0]?.lines).toContain("Съедено 220 из 2000 ккал, остаток 1780");
    const found = await foodSearch(hub.services)[0]?.search({
      userId: hub.owner.userId,
      query: "творог",
      limit: 5,
    });
    expect(found?.[0]?.title).toBe("Творог Acme");
    const [meals] = linkableFood(hub.services);
    expect(
      await meals?.search?.({
        userId: hub.owner.userId,
        query: "творог",
        limit: 5,
        locale: "ru",
        timeZone: ZONE,
      }),
    ).toHaveLength(1);
    const commands = new Map(foodCommands(hub.services).map((item) => [item.name, item]));
    const run = (name: string, args: string) => commands.get(name)?.run({ args, ctx: hub.owner });
    expect(await run("log", "банан")).toMatchObject({ tool: "food.log" });
    expect(await run("log", "манты")).toHaveProperty("reply");
    expect(await run("water", "")).toMatchObject({ tool: "food.water", input: { ml: 250 } });
    expect(await run("code", CODE)).toMatchObject({ reply: expect.stringContaining("Творог") });
    expect(await run("today", "")).toMatchObject({ reply: expect.stringContaining("220") });
  });

  test("the brief keeps quiet for an owner who writes nothing", async () => {
    const hub = world(database);
    const request = { ...hub.owner, edition: "morning" as const, date: TODAY, timeZone: ZONE };
    expect(await foodBrief(hub.services)(request)).toEqual([]);
  });
});
