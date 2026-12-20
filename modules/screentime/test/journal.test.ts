import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { readBook } from "../src/backend/actions/book.ts";
import { screenBrief } from "../src/backend/brief.ts";
import { screenLayer } from "../src/backend/calendar-layer.ts";
import { screenCommands } from "../src/backend/commands.ts";
import { screenCounter } from "../src/backend/counter.ts";
import { linkableDays } from "../src/backend/linkable.ts";
import { reportCard, reportEntity } from "../src/backend/report-entity.ts";
import type { ScreenTimeDb } from "../src/backend/db.ts";
import { screenViews } from "../src/backend/views.ts";
import {
  DayViewSchema,
  OverviewSchema,
  ScreenshotsSchema,
  SettingsViewSchema,
  TrendsSchema,
} from "../src/shared/contract.ts";
import { STALE_READING_MS } from "../src/shared/limits.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { NOW, type World, world } from "./support/setup.ts";

let database: Database;

beforeAll(async () => {
  database = await startDatabase();
}, 120_000);

afterAll(async () => database.stop());

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

const READ = JSON.stringify({
  reports: [
    {
      date: "2026-12-02",
      device: "android",
      totalMinutes: 312,
      items: [
        { name: "YouTube", minutes: 80 },
        { name: "Telegram", minutes: 48 },
        { name: "Acme Notes", minutes: 20 },
      ],
    },
  ],
});

const upload = (hub: World, image: Buffer = PNG) =>
  hub.request("POST", "/screenshots", { body: { images: [image.toString("base64")] } });

const shots = async (hub: World) =>
  ScreenshotsSchema.parse((await hub.request("GET", "/screenshots")).body).screenshots;

const overviewOf = async (hub: World, query: Record<string, string> = {}) =>
  OverviewSchema.parse((await hub.request("GET", "/overview", { query })).body);

const record = async (hub: World, date: string, device = "android") =>
  DayViewSchema.parse((await hub.request("GET", "/day", { query: { date, device } })).body).record;

const categoryId = async (hub: World, name: string): Promise<string> => {
  const book = await readBook(hub.services, hub.owner);
  const found = book.categories.find((category) => category.name === name);
  if (!found) throw new Error(`no category ${name}`);
  return found.id;
};

const log = (hub: World, input: Record<string, unknown>) => hub.call("screentime.log", input);

const youtube = (minutes: number, date?: string) => ({
  ...(date && { date }),
  items: [{ name: "YouTube", minutes }],
});

describe("the book", () => {
  test("starts with categories and rules once, in the language of the owner", async () => {
    const hub = world(database);
    const book = await readBook(hub.services, hub.owner);
    expect(book.categories.map((item) => item.name)).toContain("Видео");
    expect(book.rules.length).toBeGreaterThan(20);
    const video = await categoryId(hub, "Видео");
    await hub.request("DELETE", "/category", { query: { id: video } });
    const after = await readBook(hub.services, hub.owner);
    expect(after.categories).toHaveLength(book.categories.length - 1);
    expect(after.rules.some((rule) => rule.categoryId === video)).toBe(false);
  });

  test("a rule set by a phrase recounts the past and can be undone", async () => {
    const hub = world(database);
    await log(hub, { items: [{ name: "Acme Notes", minutes: 30 }] });
    const input = { app: "Acme Notes", category: "Заметки" };
    expect(await hub.call("screentime.set_category", input)).toMatchObject({ madeCategory: true });
    const found = await overviewOf(hub);
    expect(found.apps[0]?.categoryId).toBe(await categoryId(hub, "Заметки"));
    await hub.undo("screentime.set_category", input);
    expect((await overviewOf(hub)).apps[0]?.categoryId).toBeNull();
    expect(
      (await readBook(hub.services, hub.owner)).categories.map((item) => item.name),
    ).not.toContain("Заметки");
  });

  test("undo leaves what was put into the new category since, and what is already gone", async () => {
    const hub = world(database);
    const first = { app: "Acme Draw", category: "Дизайн" };
    await hub.call("screentime.set_category", first);
    await hub.call("screentime.set_category", { app: "Acme Paint", category: "Дизайн" });
    await hub.undo("screentime.set_category", first);
    const book = await readBook(hub.services, hub.owner);
    const design = await categoryId(hub, "Дизайн");
    expect(book.rules.filter((rule) => rule.categoryId === design)).toMatchObject([
      { pattern: "Acme Paint" },
    ]);

    const limit = { category: "Дизайн", minutes: 60 };
    await hub.call("screentime.set_limit", limit);
    await hub.call("screentime.set_category", first);
    await hub.request("DELETE", "/category", { query: { id: design } });
    await hub.undo("screentime.set_category", first);
    await hub.undo("screentime.set_limit", limit);
    expect(await hub.services.limits.list(hub.owner.userId)).toEqual([]);
  });

  test("a category of another owner or a removed one is not there to change", async () => {
    const hub = world(database);
    const id = await categoryId(world(database), "Видео");
    const answer = await hub.request("PUT", "/category", {
      body: { id, name: "Acme", color: "car" },
    });
    expect(answer).toMatchObject({ status: 404, body: { code: "SCREENTIME_NOT_FOUND" } });
    expect((await readBook(hub.services, hub.owner)).categories).toHaveLength(6);
  });

  test("refuses a second category of one name", async () => {
    const hub = world(database);
    await readBook(hub.services, hub.owner);
    const answer = await hub.request("PUT", "/category", { body: { name: "видео", color: "car" } });
    expect(answer).toMatchObject({ status: 409, body: { code: "SCREENTIME_NAME_TAKEN" } });
  });
});

const body = (name: string, minutes: number) => ({
  date: "2026-12-02",
  device: "mac",
  items: [{ name, minutes }],
});

describe("writing by hand and by phrase", () => {
  test("a phrase sets the time of an app, and undo brings the earlier one back", async () => {
    const hub = world(database);
    await log(hub, { device: "android", totalMinutes: 200, ...youtube(60) });
    // with no device named the only one of the day is meant
    await log(hub, youtube(90));
    expect(await record(hub, "2026-12-03")).toMatchObject({
      totalMinutes: 200,
      items: [{ name: "YouTube", minutes: 90 }],
    });
    await hub.undo("screentime.log", youtube(90));
    expect((await record(hub, "2026-12-03"))?.items[0]?.minutes).toBe(60);
    await hub.undo("screentime.log", { device: "android", totalMinutes: 200, ...youtube(60) });
    expect(await record(hub, "2026-12-03")).toBeNull();
  });

  test("refuses a day to come and an empty record", async () => {
    const hub = world(database);
    await expect(log(hub, youtube(10, "2026-12-04"))).rejects.toThrow("SCREENTIME_FUTURE_DAY");
    await expect(log(hub, {})).rejects.toThrow("SCREENTIME_INVALID");
  });

  test("the form adds to a day when new and replaces it when opened", async () => {
    const hub = world(database);
    await hub.request("POST", "/day", { body: body("Xcode", 100) });
    await hub.request("POST", "/day", { body: body("Slack", 20) });
    expect((await record(hub, "2026-12-02", "mac"))?.items).toHaveLength(2);
    await hub.request("PUT", "/day", { body: body("Slack", 25) });
    expect((await record(hub, "2026-12-02", "mac"))?.items).toEqual([
      { name: "Slack", kind: "app", minutes: 25 },
    ]);
  });

  test("removes one app, then the day, after a preview", async () => {
    const hub = world(database);
    await log(hub, {
      items: [
        { name: "A", minutes: 5 },
        { name: "B", minutes: 6 },
      ],
    });
    const one = { date: "2026-12-03", name: "a" };
    expect(await hub.preview("screentime.remove", one)).toMatchObject({ kind: "properties" });
    await hub.call("screentime.remove", one);
    expect((await record(hub, "2026-12-03", "other"))?.items.map((item) => item.name)).toEqual([
      "B",
    ]);
    await hub.call("screentime.remove", { date: "2026-12-03" });
    expect(await record(hub, "2026-12-03", "other")).toBeNull();
    await expect(hub.call("screentime.remove", { date: "2026-12-03" })).rejects.toThrow(
      "SCREENTIME_NOT_FOUND",
    );
  });

  test("one owner never sees the figures of another", async () => {
    const first = world(database);
    const second = world(database);
    await log(first, youtube(40));
    expect((await overviewOf(second)).total).toBe(0);
    const video = await categoryId(first, "Видео");
    const answer = await second.request("DELETE", "/category", { query: { id: video } });
    expect(answer.status).toBe(404);
  });
});

describe("a screenshot", () => {
  test("is queued, read by the vision role and saved only after a check", async () => {
    const hub = world(database);
    hub.model.answer = READ;
    expect((await upload(hub)).status).toBe(202);
    expect(await shots(hub)).toMatchObject([{ status: "queued" }]);
    expect(hub.artifacts).toMatchObject([{ kind: "image", mime: "image/png" }]);
    await hub.deliver();
    expect(hub.asked[0]).toMatchObject({ role: "vision", images: [{ mime: "image/png" }] });
    const [shot] = await shots(hub);
    expect(shot).toMatchObject({ status: "ready", reports: [{ date: "2026-12-02" }] });
    expect((await overviewOf(hub)).total).toBe(0);
    expect(await screenCounter(hub.services)({ ...hub.owner, date: "2026-12-03" })).toBe(1);

    const accept = { id: shot?.id, reports: shot?.reports };
    expect((await hub.request("POST", "/screenshots/accept", { body: accept })).status).toBe(200);
    expect(await shots(hub)).toEqual([]);
    const found = await overviewOf(hub, { period: "day", date: "2026-12-02" });
    expect(found.total).toBe(312);
    expect(found.shares.map((share) => share.minutes)).toEqual([164, 80, 48, 20]);
    expect((await hub.request("POST", "/screenshots/accept", { body: accept })).status).toBe(404);
  });

  test("a delivery that comes twice asks the model once", async () => {
    const hub = world(database);
    hub.model.answer = READ;
    await upload(hub);
    const [event] = hub.published.filter((item) => item.type === "screentime.screenshot_queued");
    if (!event) throw new Error("nothing queued");
    hub.published.push(event);
    await hub.deliver();
    expect(hub.asked).toHaveLength(1);
  });

  test("without a model fails with words to act on, and is read on a retry", async () => {
    const hub = world(database);
    hub.model.refusal = "AI_NOT_CONFIGURED";
    await upload(hub);
    await hub.deliver();
    const [failed] = await shots(hub);
    expect(failed).toMatchObject({ status: "failed", error: "SCREENTIME_NO_VISION" });
    hub.model.refusal = null;
    hub.model.answer = READ;
    await hub.request("POST", "/screenshots/retry", { body: { id: failed?.id } });
    await hub.deliver();
    expect(await shots(hub)).toMatchObject([{ status: "ready" }]);
  });

  test.each([
    ["AI_MODULE_TOKENS_SPENT", "", "SCREENTIME_AI_LIMIT"],
    ["AI_PROVIDER_QUOTA", "", "SCREENTIME_READ_FAILED"],
    [null, '{"reports":[]}', "SCREENTIME_NOT_UNDERSTOOD"],
  ])("a refusal %p of the model is %s%s", async (refusal, answer, code) => {
    const hub = world(database);
    hub.model.refusal = refusal;
    hub.model.answer = answer;
    await upload(hub);
    await hub.deliver();
    expect(await shots(hub)).toMatchObject([{ status: "failed", error: code }]);
  });

  test("refuses what is not a picture, and goes on without the library", async () => {
    const hub = world(database);
    const text = await upload(hub, Buffer.from("not a picture"));
    expect(text).toMatchObject({ status: 422, body: { code: "SCREENTIME_PICTURE_REFUSED" } });
    hub.broken.artifacts = true;
    expect((await upload(hub)).status).toBe(202);
  });

  test("leaves nothing behind when the queue is down", async () => {
    const hub = world(database);
    hub.broken.queue = true;
    await expect(upload(hub)).rejects.toThrow("the queue is down");
    await Bun.sleep(200);
    expect(await shots(hub)).toEqual([]);
  });

  test("a late failure does not spoil a reading that came through", async () => {
    const hub = world(database);
    hub.model.answer = READ;
    await upload(hub);
    await hub.deliver();
    const id = (await shots(hub))[0]?.id ?? "";
    await hub.services.screenshots.fail(hub.owner.userId, id, "SCREENTIME_READ_FAILED", NOW);
    expect(await shots(hub)).toMatchObject([{ status: "ready", error: null }]);
  });

  test("a reading that was cut short can be asked again", async () => {
    const hub = world(database);
    await upload(hub);
    const [shot] = await shots(hub);
    const early = await hub.request("POST", "/screenshots/retry", { body: { id: shot?.id } });
    expect(early.status).toBe(409);
    await database.pool.query("UPDATE screenshot SET updated_at = $1 WHERE id = $2", [
      new Date(NOW.getTime() - STALE_READING_MS - 1000),
      shot?.id,
    ]);
    expect(await shots(hub)).toMatchObject([{ stale: true }]);
    const late = await hub.request("POST", "/screenshots/retry", { body: { id: shot?.id } });
    expect(late.status).toBe(200);
  });

  test("sent to the chat becomes a draft, and a newer one takes its place", async () => {
    const hub = world(database);
    const report = { date: "2026-12-02", device: "android", totalMinutes: 100, items: [] };
    await hub.call("screentime.propose_report", report);
    await hub.call("screentime.propose_report", { ...report, totalMinutes: 120 });
    expect(hub.drafts.map((draft) => draft.entity)).toEqual(["report", "report"]);
    expect(hub.discarded).toHaveLength(1);
    expect((await overviewOf(hub)).total).toBe(0);

    const entity = reportEntity(hub.services);
    const payload = entity.schema.parse(hub.drafts[1]?.payload);
    const db = hub.services.ctx.db<ScreenTimeDb>();
    const saved = await db.transaction().execute((tx) => entity.commit(hub.owner, payload, tx));
    expect(saved).toEqual({ id: "2026-12-02", updated: false });
    expect((await overviewOf(hub)).total).toBe(120);
    expect(await entity.evaluate?.(hub.owner, payload)).toHaveProperty("note");
    const card = reportCard(hub.services);
    const data = await card.load({ params: card.params.parse(payload), ctx: hub.owner });
    expect(card.render(data, (key) => key)).toMatchObject({ type: "card" });
  });
});

describe("limits", () => {
  test("warn once a day and never block", async () => {
    const hub = world(database);
    await readBook(hub.services, hub.owner);
    const input = { category: "Видео", minutes: 60 };
    await hub.call("screentime.set_limit", input);
    await log(hub, youtube(50));
    expect(hub.notified).toHaveLength(0);
    await log(hub, youtube(70));
    await log(hub, youtube(90));
    expect(hub.notified).toHaveLength(1);
    expect(hub.notified[0]).toMatchObject({ title: "Лимит «Видео» превышен" });
    expect((await overviewOf(hub)).limits).toMatchObject([{ used: 90, over: true }]);
  });

  test("keep quiet about old days, the brief channel and a switched off limit", async () => {
    const hub = world(database);
    await hub.call("screentime.set_limit", { minutes: 30 });
    await log(hub, youtube(100, "2026-11-10"));
    await hub.call("screentime.set_limit", { minutes: 30, period: "week", channel: "brief" });
    await hub.call("screentime.set_limit", { minutes: 30, enabled: false });
    await log(hub, youtube(100));
    expect(hub.notified).toHaveLength(0);
  });

  test("try again when the notification did not go", async () => {
    const hub = world(database);
    hub.broken.notify = true;
    await hub.call("screentime.set_limit", { minutes: 30 });
    await log(hub, youtube(100));
    hub.broken.notify = false;
    await log(hub, youtube(101));
    expect(hub.notified).toHaveLength(1);
  });

  test("a saved draft crosses a limit through the event of the module", async () => {
    const hub = world(database);
    await hub.call("screentime.set_limit", { minutes: 30 });
    const entity = reportEntity(hub.services);
    const payload = entity.schema.parse({
      date: "2026-12-02",
      device: "mac",
      totalMinutes: 90,
      items: [],
    });
    await hub.services.ctx
      .db<ScreenTimeDb>()
      .transaction()
      .execute((tx) => entity.commit(hub.owner, payload, tx));
    await hub.services.ctx.events.emit(
      "screentime.report_saved",
      { id: "2026-12-02" },
      { userId: hub.owner.userId },
    );
    await hub.deliver();
    expect(hub.notified).toHaveLength(1);
  });

  test("are set, undone and removed", async () => {
    const hub = world(database);
    const first = { category: "Видео", minutes: 60 };
    const second = { category: "Видео", minutes: 45 };
    await readBook(hub.services, hub.owner);
    await hub.call("screentime.set_limit", first);
    await hub.call("screentime.set_limit", second);
    await hub.undo("screentime.set_limit", second);
    expect(await hub.services.limits.list(hub.owner.userId)).toMatchObject([{ minutes: 60 }]);
    await hub.undo("screentime.set_limit", first);
    expect(await hub.services.limits.list(hub.owner.userId)).toEqual([]);
    await expect(
      hub.call("screentime.set_limit", { category: "Нет такой", minutes: 5 }),
    ).rejects.toThrow("Видео");
    await hub.call("screentime.set_limit", { minutes: 600 });
    expect(await hub.preview("screentime.remove_limit", {})).toMatchObject({ kind: "properties" });
    await hub.call("screentime.remove_limit", {});
    expect(await hub.services.limits.list(hub.owner.userId)).toEqual([]);
    const long = await hub.request("PUT", "/limit", {
      body: { categoryId: null, period: "day", minutes: 2000, channel: "brief", enabled: true },
    });
    expect(long.status).toBe(422);
  });
});

const filled = async (): Promise<World> => {
  const hub = world(database);
  for (const date of ["2026-11-23", "2026-11-24", "2026-11-25"]) await log(hub, youtube(60, date));
  for (const date of ["2026-11-30", "2026-12-01", "2026-12-02"]) await log(hub, youtube(90, date));
  return hub;
};

describe("what the hub shows", () => {
  test("the week by category with its change, and the trends", async () => {
    const hub = await filled();
    const week = await overviewOf(hub);
    expect(week).toMatchObject({
      total: 270,
      days: 3,
      average: 90,
      change: 30,
      latest: "2026-12-02",
    });
    expect(week.columns).toHaveLength(7);
    expect((await overviewOf(hub, { period: "month" })).columns).toHaveLength(31);
    const trends = TrendsSchema.parse((await hub.request("GET", "/trends")).body);
    expect(trends.weeks.slice(-2).map((item) => item.total)).toEqual([60, 90]);
    expect(trends.rows[0]).toMatchObject({ latest: 90, change: 30 });
    const settings = SettingsViewSchema.parse((await hub.request("GET", "/rules")).body);
    expect(settings.categories.find((item) => item.name === "Видео")?.minutes).toBe(450);
  });

  test("tools answer the questions with figures counted by code", async () => {
    const hub = await filled();
    expect(await hub.call("screentime.summary", {})).toMatchObject({
      totalMinutes: 270,
      daysWithFigures: 3,
      daysWithoutFigures: 1,
      changePerDay: "+30 мин",
    });
    expect(await hub.call("screentime.day", {})).toMatchObject({ date: "2026-12-02" });
    expect(await hub.call("screentime.categories", {})).toHaveProperty("categories");
  });

  test("the brief speaks of yesterday and of limits, and is silent without figures", async () => {
    const hub = await filled();
    const brief = screenBrief(hub.services);
    const asked = { ...hub.owner, date: "2026-12-03", edition: "morning" as const };
    await hub.call("screentime.set_limit", { minutes: 30, channel: "brief" });
    const [section] = await brief(asked);
    expect(section?.lines).toHaveLength(2);
    expect(section?.lines[0]).toContain("1 ч 30 мин");
    expect(await brief({ ...asked, edition: "evening" })).toEqual([]);
  });

  test("days are found to link by the words of their date, the newest first", async () => {
    const hub = await filled();
    const links = linkableDays(hub.services);
    const found = await links.search({ ...hub.owner, query: "ноября", limit: 2 });
    expect(found.map((day) => day.id)).toEqual(["2026-11-30", "2026-11-25"]);
    expect(await links.search({ ...hub.owner, query: "02.12", limit: 5 })).toMatchObject([
      { id: "2026-12-02", subtitle: "Экран 1 ч 30 мин" },
    ]);
    expect(await links.resolve({ ...hub.owner, ids: ["2026-12-01", "nonsense"] })).toHaveLength(1);
  });

  test("the calendar shows the total of a day only when switched on", async () => {
    const hub = await filled();
    const range = {
      ...hub.owner,
      from: "2026-11-29T21:00:00Z",
      to: "2026-12-06T21:00:00Z",
    };
    const layer = screenLayer(hub.services);
    expect(await layer.load(range)).toEqual([]);
    hub.settings.set("showInCalendar", true);
    const items = await layer.load(range);
    expect(items.map((item) => item.start)).toEqual(
      ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"].slice(1),
    );
    expect(items[0]).toMatchObject({ allDay: true, title: "Экран 1 ч 30 мин" });
  });

  test("the widgets draw an empty hub and a full one", async () => {
    const empty = world(database);
    const full = await filled();
    for (const hub of [empty, full]) {
      for (const view of screenViews(hub.services)) {
        const data = await view.load({ params: view.params.parse({}), ctx: hub.owner });
        expect(view.render(data, (key) => key)).toMatchObject({ type: "card" });
      }
    }
  });

  test("the bot writes and reads without a model", async () => {
    const hub = world(database);
    const [write, read] = screenCommands(hub.services);
    const run = (args: string) => write?.run({ args, ctx: hub.owner });
    expect(await run("")).toHaveProperty("reply");
    expect(await run("youtube много")).toHaveProperty("reply");
    expect(await run("вчера android youtube 1ч, всего 3ч")).toEqual({
      tool: "screentime.log",
      input: {
        date: "2026-12-02",
        device: "android",
        totalMinutes: 180,
        items: [{ name: "youtube", minutes: 60 }],
      },
    });
    await log(hub, youtube(60));
    const answer = await read?.run({ args: "", ctx: hub.owner });
    expect(answer).toHaveProperty("reply");
    expect(hub.asked).toHaveLength(0);
  });
});
