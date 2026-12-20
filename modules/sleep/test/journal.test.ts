import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { sleepBrief } from "../src/backend/brief.ts";
import { sleepLayer } from "../src/backend/calendar-layer.ts";
import { sleepCommands } from "../src/backend/commands.ts";
import { sleepCounter } from "../src/backend/counter.ts";
import type { SleepDb } from "../src/backend/db.ts";
import { eveningAdvice } from "../src/backend/evening.ts";
import { linkableNights } from "../src/backend/linkable.ts";
import { nightCard, nightEntity } from "../src/backend/night-entity.ts";
import { sleepSearch } from "../src/backend/search.ts";
import { sleepViews } from "../src/backend/views.ts";
import {
  OneNightSchema,
  OverviewSchema,
  PatternsSchema,
  ScreenshotsSchema,
  TonightSchema,
  TrendsSchema,
} from "../src/shared/contract.ts";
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

const READ = JSON.stringify({
  nights: [
    {
      date: TODAY,
      bedTime: "23:48",
      wakeTime: "07:05",
      asleepMinutes: 412,
      deepMinutes: 62,
      remMinutes: 90,
      heartRateAvg: 54,
    },
  ],
});

const overviewOf = async (hub: World) =>
  OverviewSchema.parse((await hub.request("GET", "/overview")).body);

const shots = async (hub: World) =>
  ScreenshotsSchema.parse((await hub.request("GET", "/screenshots")).body).screenshots;

const upload = (hub: World, image: Buffer = PNG) =>
  hub.request("POST", "/screenshots", { body: { images: [image.toString("base64")] } });

const log = (hub: World, input: Record<string, unknown>) => hub.call("sleep.log", input);

const nightOn = (hub: World, date: string) => hub.services.nights.byDate(hub.owner.userId, date);

const ordinary = (hub: World, back: number, changes: Record<string, unknown> = {}) =>
  log(hub, { date: day(back), bedTime: "23:30", wakeTime: "07:30", ...changes });

describe("nights without a model", () => {
  test("the form writes, opens, corrects and removes a night", async () => {
    const hub = world(database);
    const saved = await hub.request("POST", "/night", {
      body: { date: TODAY, bedTime: "23:30", wakeTime: "07:00", awakeMinutes: 20 },
    });
    expect(saved).toMatchObject({ status: 200, body: { done: true } });
    const latest = (await overviewOf(hub)).latest;
    expect(latest).toMatchObject({ date: TODAY, asleep: 430, source: "manual" });
    const id = latest?.id ?? "";
    await hub.request("PUT", "/night", { body: { id, date: day(1), asleepMinutes: 400 } });
    const opened = OneNightSchema.parse(
      (await hub.request("GET", "/night", { query: { id } })).body,
    );
    expect(opened.night).toMatchObject({ date: day(1), bedTime: null, asleep: 400 });
    expect(await hub.request("DELETE", "/night", { query: { id } })).toMatchObject({ status: 200 });
    expect((await overviewOf(hub)).latest).toBeNull();
    expect(hub.asked).toHaveLength(0);
  });

  test("a bad night, a future one and a taken day answer with their codes", async () => {
    const hub = world(database);
    const post = (body: unknown) => hub.request("POST", "/night", { body });
    expect(await post({ date: TODAY })).toMatchObject({ body: { code: "SLEEP_INVALID" } });
    expect(await post({ date: "2027-01-01", asleepMinutes: 400 })).toMatchObject({
      body: { code: "SLEEP_FUTURE_NIGHT" },
    });
    await post({ date: TODAY, asleepMinutes: 400 });
    await post({ date: day(1), asleepMinutes: 400 });
    const id = (await nightOn(hub, day(1)))?.id;
    expect(
      await hub.request("PUT", "/night", { body: { id, date: TODAY, asleepMinutes: 300 } }),
    ).toMatchObject({ status: 409, body: { code: "SLEEP_DATE_TAKEN" } });
  });

  test("another owner sees nothing of it", async () => {
    const hub = world(database);
    const stranger = world(database);
    await ordinary(hub, 0);
    const id = (await nightOn(hub, TODAY))?.id ?? "";
    expect(
      OneNightSchema.parse((await stranger.request("GET", "/night", { query: { id } })).body).night,
    ).toBeNull();
    expect(await stranger.request("DELETE", "/night", { query: { id } })).toMatchObject({
      status: 404,
    });
    expect((await overviewOf(stranger)).latest).toBeNull();
  });

  test("a tool adds to a night and undo brings the earlier one back", async () => {
    const hub = world(database);
    await log(hub, { bedTime: "00:30", wakeTime: "07:00" });
    const first = await nightOn(hub, TODAY);
    const rated = { feeling: 2, note: "жарко" };
    await log(hub, rated);
    expect(await nightOn(hub, TODAY)).toMatchObject({
      bedTime: "00:30",
      feeling: 2,
      id: first?.id,
    });
    await hub.undo("sleep.log", rated);
    expect(await nightOn(hub, TODAY)).toMatchObject({ feeling: null, note: "" });
    await hub.undo("sleep.log", { bedTime: "00:30", wakeTime: "07:00" });
    expect(await nightOn(hub, TODAY)).toBeNull();
  });

  test("removing shows what goes and needs a night to be there", async () => {
    const hub = world(database);
    await ordinary(hub, 1);
    expect(await hub.preview("sleep.remove", { date: day(1) })).toMatchObject({
      kind: "properties",
    });
    await hub.call("sleep.remove", { date: day(1) });
    await expect(hub.call("sleep.remove", { date: day(1) })).rejects.toThrow("SLEEP_NOT_FOUND");
  });

  test("the agent reads a night with its score and a week against the one before", async () => {
    const hub = world(database);
    for (const back of [0, 1, 2, 3, 7, 8, 9, 10]) {
      await ordinary(hub, back, back < 7 ? { wakeTime: "06:00" } : {});
    }
    expect(await hub.call("sleep.night", {})).toMatchObject({
      night: { date: TODAY, asleep: "6 ч 30 мин" },
    });
    expect(await hub.call("sleep.summary", {})).toMatchObject({
      average: { nights: 4, asleepMinutes: 390 },
      before: { nights: 4, asleepMinutes: 480 },
      tooFewForATrend: false,
    });
  });

  test("trends give a column a night, and a column a week over a quarter", async () => {
    const hub = world(database);
    await ordinary(hub, 0);
    await ordinary(hub, 8);
    const read = async (period: string) =>
      TrendsSchema.parse((await hub.request("GET", "/trends", { query: { period } })).body);
    const week = await read("week");
    expect(week.columns).toHaveLength(7);
    expect(week.columns.at(-1)).toMatchObject({ from: TODAY, nights: 1, asleep: 480 });
    const quarter = await read("quarter");
    expect(quarter.weekly).toBe(true);
    expect(quarter.columns).toHaveLength(13);
    expect(quarter.columns.at(-1)).toMatchObject({ from: day(6), nights: 1 });
    expect(quarter.columns.at(-2)).toMatchObject({ nights: 1 });
  });
});

describe("screenshots", () => {
  test("are read by the queue into a night the owner checks", async () => {
    const hub = world(database);
    hub.model.answer = READ;
    expect(await upload(hub)).toMatchObject({ status: 202 });
    expect((await shots(hub))[0]?.status).toBe("queued");
    await hub.deliver();
    const [shot] = await shots(hub);
    expect(shot).toMatchObject({ status: "ready", nights: [{ date: TODAY, asleepMinutes: 412 }] });
    expect(hub.asked[0]).toMatchObject({ role: "vision" });
    expect(hub.asked[0]?.prompt).not.toContain(hub.owner.userId);
    expect(hub.artifacts).toHaveLength(1);
    expect(await nightOn(hub, TODAY)).toBeNull();
    expect(
      await sleepCounter(hub.services)({ userId: hub.owner.userId, date: TODAY, timeZone: ZONE }),
    ).toBe(1);
    const body = { id: shot?.id, nights: shot?.nights };
    expect(await hub.request("POST", "/screenshots/accept", { body })).toMatchObject({
      status: 200,
    });
    expect(await nightOn(hub, TODAY)).toMatchObject({ source: "screenshot", deepMinutes: 62 });
    expect(await shots(hub)).toHaveLength(0);
    expect(await hub.request("POST", "/screenshots/accept", { body })).toMatchObject({
      status: 404,
    });
  });

  test("without a model say so and keep the picture for a retry", async () => {
    const hub = world(database);
    hub.model.refusal = "AI_NOT_CONFIGURED";
    await upload(hub);
    await hub.deliver();
    const [shot] = await shots(hub);
    expect(shot).toMatchObject({ status: "failed", error: "SLEEP_NO_VISION" });
    hub.model.refusal = null;
    hub.model.answer = '{"nights":[]}';
    await hub.request("POST", "/screenshots/retry", { body: { id: shot?.id } });
    await hub.deliver();
    expect((await shots(hub))[0]?.error).toBe("SLEEP_NOT_UNDERSTOOD");
    await hub.request("DELETE", "/screenshots", { query: { id: shot?.id ?? "" } });
    expect(await shots(hub)).toHaveLength(0);
  });

  test("refuse what is not a picture and survive a library that is closed", async () => {
    const hub = world(database);
    expect(await upload(hub, Buffer.from("hello"))).toMatchObject({
      body: { code: "SLEEP_PICTURE_REFUSED" },
    });
    hub.broken.artifacts = true;
    expect(await upload(hub)).toMatchObject({ status: 202 });
    hub.broken.queue = true;
    await expect(upload(hub)).rejects.toThrow("queue");
    expect(await shots(hub)).toHaveLength(1);
  });

  test("a late failure does not spoil a reading that came through", async () => {
    const hub = world(database);
    hub.model.answer = READ;
    await upload(hub);
    await hub.deliver();
    const id = (await shots(hub))[0]?.id ?? "";
    await hub.services.screenshots.fail(hub.owner.userId, id, "SLEEP_READ_FAILED", NOW);
    expect((await shots(hub))[0]).toMatchObject({ status: "ready", error: null });
  });

  test("a reading that stopped half way may be started again", async () => {
    const hub = world(database);
    await upload(hub);
    const [shot] = await shots(hub);
    await hub.services.screenshots.claim(
      hub.owner.userId,
      shot?.id ?? "",
      new Date(NOW.getTime() - STALE_READING_MS - 1000),
    );
    expect((await shots(hub))[0]?.stale).toBe(true);
    expect(
      await hub.request("POST", "/screenshots/retry", { body: { id: shot?.id } }),
    ).toMatchObject({ status: 200 });
  });
});

describe("drafts from the chat", () => {
  test("write nothing until saved, and the save merges into the night", async () => {
    const hub = world(database);
    await log(hub, { feeling: 4, asleepMinutes: 400 });
    const fields = { date: TODAY, bedTime: "23:48", wakeTime: "07:05", asleepMinutes: 412 };
    await hub.call("sleep.propose_night", fields);
    await hub.call("sleep.propose_night", fields);
    expect(hub.drafts).toHaveLength(2);
    expect(hub.discarded).toHaveLength(1);
    expect((await nightOn(hub, TODAY))?.bedTime).toBeNull();
    const entity = nightEntity(hub.services);
    expect(await entity.evaluate?.(hub.owner, fields)).toHaveProperty("note");
    const saved = await hub.services.ctx
      .db<SleepDb>()
      .transaction()
      .execute((tx) => entity.commit(hub.owner, fields, tx));
    expect(saved.updated).toBe(true);
    expect(await nightOn(hub, TODAY)).toMatchObject({ bedTime: "23:48", feeling: 4 });
    const card = nightCard(hub.services);
    const loaded = await card.load({ params: fields, ctx: hub.owner });
    expect(card.render(loaded, (key) => key).type).toBe("card");
  });

  test("a night that cannot be is refused before a card is made", async () => {
    const hub = world(database);
    await expect(hub.call("sleep.propose_night", { date: TODAY, deepMinutes: 40 })).rejects.toThrow(
      "SLEEP_INVALID",
    );
    expect(hub.drafts).toHaveLength(0);
  });
});

const advice = async (hub: World) =>
  TonightSchema.parse((await hub.request("GET", "/tonight")).body);

describe("tonight", () => {
  test("counts the first event of tomorrow, sport and tasks, and sends no model anything", async () => {
    const hub = world(database);
    for (const back of [0, 1, 2]) await ordinary(hub, back);
    hub.events.push(meeting("Планёрка Acme", `${day(-1)}T08:00`, `${day(-1)}T09:00`));
    hub.exported.set("mosaic.sport/dayLoad", () => ({
      days: [
        { date: TODAY, workouts: 1, level: "hard", planned: { workouts: 0, start: null } },
        { date: day(-1), workouts: 0, level: "rest", planned: { workouts: 1, start: "18:00" } },
      ],
    }));
    hub.exported.set("mosaic.tasks/getToday", () => ({
      date: day(-1),
      tasks: Array.from({ length: 5 }, () => ({ done: false, estimateMinutes: 30 })),
    }));
    const found = await advice(hub);
    expect(found).toMatchObject({
      wakeTime: "07:00",
      bedTime: "22:15",
      early: true,
      unavailable: [],
    });
    expect(found.reasons.join("\n")).toContain("Планёрка Acme");
    expect(found.reasons.join("\n")).toContain("Завтра тренировка в 18:00");
    expect(found.reasons.join("\n")).toContain("Задач к завтрашнему дню: 5, по оценкам 2 ч 30 мин");
    expect(hub.asked).toHaveLength(0);
  });

  test("works alone when no calendar and no other package answers", async () => {
    const hub = world(database);
    hub.broken.calendar = true;
    expect(await advice(hub)).toMatchObject({
      wakeFrom: "default",
      bedTime: "23:15",
      unavailable: ["calendar", "sport", "tasks"],
    });
  });

  test("after midnight the advice is still about the morning ahead", async () => {
    // 00:30 in Moscow, the day after
    const hub = world(database, new Date("2026-12-03T21:30:00Z"));
    hub.events.push(meeting("Acme standup", `${day(-1)}T08:00`, `${day(-1)}T09:00`));
    expect(await advice(hub)).toMatchObject({ wakeDate: day(-1), wakeTime: "07:00", early: true });
  });

  test("an evening event that is over holds nobody, a running one does", async () => {
    const hub = world(database);
    hub.events.push(meeting("Done", `${TODAY}T18:00`, `${TODAY}T19:30`));
    expect((await advice(hub)).reasons).toEqual([]);
    hub.events.push(meeting("Concert", `${TODAY}T21:00`, `${day(-1)}T00:30`));
    expect((await advice(hub)).reasons.join()).toContain("Concert");
  });

  test("the evening automation speaks before an early morning only, unless told otherwise", async () => {
    const hub = world(database);
    const run = () =>
      eveningAdvice(hub.services).run({
        params: {},
        ctx: { ...hub.owner, trigger: "schedule" },
      });
    expect(await run()).toEqual({ sent: false });
    hub.settings.set("eveningAdvice", "always");
    expect(await run()).toEqual({ sent: true });
    hub.settings.set("eveningAdvice", "early");
    hub.events.push(meeting("Ранний созвон", `${day(-1)}T07:30`, `${day(-1)}T08:00`));
    expect(await run()).toEqual({ sent: true });
    expect(hub.notified.at(-1)).toMatchObject({
      title: "Лечь до 22:15, подъём в 06:30",
      key: `bedtime:${TODAY}`,
    });
    hub.settings.set("eveningAdvice", "off");
    expect(await run()).toEqual({ sent: false });
  });
});

describe("patterns", () => {
  test("compare nights after workouts with the others, by code", async () => {
    const hub = world(database);
    for (let back = 0; back < 10; back += 1) {
      await ordinary(hub, back, back % 2 === 0 ? { bedTime: "01:00" } : {});
    }
    hub.exported.set("mosaic.sport/dayLoad", () => ({
      days: [1, 3, 5, 7, 9].map((back) => ({
        date: day(back),
        workouts: 1,
        level: "moderate",
        planned: { workouts: 0, start: null },
      })),
    }));
    hub.exported.set("mosaic.sport/workouts", () => ({
      workouts: [1, 3, 5, 7, 9].map((back) => ({ date: day(back), time: "20:00" })),
    }));
    const found = PatternsSchema.parse((await hub.request("GET", "/patterns")).body);
    expect(found.nights).toBe(10);
    expect(found.findings.find((item) => item.factor === "workout")).toMatchObject({
      verdict: "shorter",
      with: { nights: 5, asleep: 390 },
      without: { nights: 5, asleep: 480 },
    });
    expect(found.waiting.map((item) => item.factor)).toContain("hardWorkout");
    const told = await hub.call("sleep.patterns", {});
    expect(told).toHaveProperty("caveat");
    expect(JSON.stringify(told)).toContain("n=5");
  });

  test("with no nights ask nobody anything", async () => {
    const hub = world(database);
    expect((await hub.request("GET", "/patterns")).body).toMatchObject({ nights: 0 });
    expect(hub.called).toHaveLength(0);
  });
});

describe("the rest of the hub", () => {
  test("the brief tells the night in the morning and the hour in the evening", async () => {
    const hub = world(database);
    const brief = sleepBrief(hub.services);
    const ask = (edition: "morning" | "evening") => brief({ edition, date: TODAY, ...hub.owner });
    expect(await ask("morning")).toEqual([]);
    expect(await ask("evening")).toEqual([]);
    await ordinary(hub, 0);
    expect((await ask("morning"))[0]?.lines[0]).toStartWith("Ночь: 8 ч, оценка");
    expect((await ask("evening"))[0]?.lines[0]).toStartWith("Лечь до");
  });

  test("the calendar shows a night across midnight, unless switched off", async () => {
    const hub = world(database);
    await ordinary(hub, 0);
    await log(hub, { date: day(1), asleepMinutes: 400 });
    const load = () =>
      sleepLayer(hub.services).load({
        userId: hub.owner.userId,
        from: "2026-11-30T00:00:00Z",
        to: "2026-12-07T00:00:00Z",
        timeZone: ZONE,
        locale: "ru",
      });
    const items = await load();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ start: `${day(1)}T23:30`, end: `${TODAY}T07:30` });
    hub.settings.set("showInCalendar", false);
    expect(await load()).toEqual([]);
  });

  test("the bot commands write and answer without a model", async () => {
    const hub = world(database);
    const [logged, night, tonight] = sleepCommands(hub.services);
    const run = async (command: typeof logged, args: string) =>
      command?.run({ args, ctx: hub.owner });
    expect(await run(logged, "23:30 7:15 4/5")).toEqual({
      tool: "sleep.log",
      input: { date: TODAY, bedTime: "23:30", wakeTime: "07:15", feeling: 4 },
    });
    expect(await run(logged, "")).toHaveProperty("reply");
    expect(await run(logged, "кофе")).toHaveProperty("reply");
    expect(await run(night, "")).toEqual({ reply: "Записей сна пока нет" });
    expect(await run(tonight, "")).toHaveProperty("reply");
    await ordinary(hub, 0);
    expect(await run(night, "")).toMatchObject({ reply: expect.stringContaining("23:30-07:30") });
  });

  test("search and links find the owner's nights", async () => {
    const hub = world(database);
    await ordinary(hub, 0, { note: "поздний кофе" });
    const id = (await nightOn(hub, TODAY))?.id ?? "";
    const query = { userId: hub.owner.userId, query: "кофе", limit: 5 };
    expect(await sleepSearch(hub.services).search(query)).toMatchObject([
      { id, path: `/m/sleep/${id}` },
    ]);
    const links = linkableNights(hub.services);
    expect(await links.resolve({ ...hub.owner, ids: [id, "nonsense"] })).toMatchObject([{ id }]);
    expect(await links.search({ ...hub.owner, query: "", limit: 5 })).toHaveLength(1);
    expect(await links.resolve({ ...world(database).owner, ids: [id] })).toEqual([]);
  });

  test("the views draw with and without nights", async () => {
    const hub = world(database);
    const draw = async () => {
      for (const view of sleepViews(hub.services)) {
        const data = await view.load({ params: {}, ctx: hub.owner });
        expect(view.render(data, (key) => key).type).toBe("card");
      }
    };
    await draw();
    await ordinary(hub, 0);
    await draw();
  });
});
