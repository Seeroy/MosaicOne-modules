import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { z } from "zod";
import { gymBrief } from "../src/backend/gym/brief.ts";
import { visitLayer } from "../src/backend/gym/calendar-layer.ts";
import { gymCommands } from "../src/backend/gym/commands.ts";
import { gymRoutes } from "../src/backend/gym/routes.ts";
import { gymViews } from "../src/backend/gym/views.ts";
import {
  DayWorkoutsSchema,
  OverviewSchema,
  ReadWordsSchema,
  VisitDetailSchema,
} from "../src/shared/gym/contract.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { idOf, pass, TODAY, type World, world } from "./support/setup.ts";

let database: Database;
beforeAll(async () => {
  database = await startDatabase();
}, 120_000);
afterAll(() => database.stop());

const ask = async (gym: World, method: "GET" | "POST", path: string, input: object) => {
  const found = gymRoutes(gym.services).find((item) => item.path === path);
  if (!found) throw new Error(`no route ${path}`);
  const { userId, locale, timeZone } = gym.owner;
  const sent = z.record(z.string(), z.string()).parse(input);
  const [query, body] = method === "GET" ? [sent, undefined] : [{}, sent];
  return found.handler({ userId, locale, timeZone, method, path, query, body });
};

describe("what the screen reads", () => {
  test("matches the contract", async () => {
    const gym = world(database);
    await pass(gym);
    const marked = idOf(
      await gym.call("sport.log_visit", {
        workout: { exercises: [{ name: "Приседания" }] },
      }),
    );

    const overview = OverviewSchema.parse((await ask(gym, "GET", "/gym/overview", {})).body);
    expect(overview.days.map((day) => day.date)).toEqual([TODAY, "2026-12-02", "2026-12-01"]);
    expect(overview).toMatchObject({ counts: { week: 1, month: 1 } });

    const detail = await ask(gym, "GET", "/gym/visit", { id: marked });
    expect(VisitDetailSchema.parse(detail.body).visit.workoutOwned).toBe(true);
    const workouts = await ask(gym, "GET", "/gym/day-workouts", { date: TODAY });
    expect(DayWorkoutsSchema.parse(workouts.body).workouts).toEqual([]);
    const read = await ask(gym, "POST", "/gym/read", { text: "присед 5 по 5 на 80" });
    expect(ReadWordsSchema.parse(read.body).lines).toHaveLength(1);
  });

  test("answers with the code of what went wrong", async () => {
    const gym = world(database);
    const missing = await ask(gym, "GET", "/gym/visit", { id: crypto.randomUUID() });
    expect(missing).toMatchObject({ status: 404, body: { code: "SPORT_NOT_FOUND" } });
    const unread = await ask(gym, "POST", "/gym/read", { text: "ничего такого" });
    expect(unread).toMatchObject({ status: 422, body: { code: "SPORT_NOT_UNDERSTOOD" } });
  });
});

const widget = async (gym: World) => {
  const [view] = gymViews(gym.services);
  if (!view) throw new Error("no view");
  const data = await view.load({ params: {}, ctx: gym.owner });
  return JSON.stringify(view.render(data, (key) => key));
};

const morning = (gym: World) =>
  gymBrief(gym.services)({ ...gym.owner, edition: "morning", date: TODAY });

describe("outside the screen", () => {
  test("the widget only offers a membership while the gym is unused", async () => {
    const gym = world(database);
    const unused = await widget(gym);
    expect(unused).toContain("gym.view.add");
    expect(unused).not.toContain("sport.check_in");
  });

  test("the widget offers to check in until the day is marked", async () => {
    const gym = world(database);
    await pass(gym);
    expect(await widget(gym)).toContain("sport.check_in");
    await gym.call("sport.check_in", {});
    expect(await widget(gym)).not.toContain("sport.check_in");
  });

  test("the bot marks a visit with words and no model", async () => {
    const gym = world(database);
    const [visit, status] = gymCommands(gym.services);
    const run = (args: string) => visit?.run({ args, ctx: gym.owner });
    expect(await run("")).toEqual({ tool: "sport.check_in", input: { date: TODAY } });
    expect(await run("вчера присед 5 по 5 на 80")).toMatchObject({
      tool: "sport.log_visit",
      input: { date: "2026-12-02" },
    });
    expect(await status?.run({ args: "", ctx: gym.owner })).toHaveProperty("reply");
    await pass(gym);
    const answer = await status?.run({ args: "", ctx: gym.owner });
    expect(answer).toMatchObject({ reply: expect.stringContaining("Acme Fit") });
  });

  test("the brief speaks only of what runs out", async () => {
    const gym = world(database);
    await pass(gym);
    expect(await morning(gym)).toEqual([]);
    await pass(gym, { club: "Acme Pool", endsOn: "2026-12-06" });
    expect(JSON.stringify(await morning(gym))).toContain("Acme Pool");
  });

  test("a pack that ran out long ago is not repeated every morning", async () => {
    const gym = world(database);
    await pass(gym, { visits: 5, usedBefore: 5, endsOn: null });
    expect(await morning(gym)).toEqual([]);
  });

  test("the calendar shows the visits", async () => {
    const gym = world(database);
    await gym.call("sport.check_in", { time: "19:30" });
    const items = await visitLayer(gym.services).load({
      ...gym.owner,
      from: "2026-12-01T00:00:00Z",
      to: "2026-12-08T00:00:00Z",
    });
    expect(items).toMatchObject([{ start: `${TODAY}T19:30`, end: `${TODAY}T20:30` }]);
  });
});
