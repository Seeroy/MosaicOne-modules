import { DataExportSchema, ManifestSchema, thrownModuleError } from "@mosaic/sdk";
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { z } from "zod";
import manifest from "../mosaic-module.json";
import { describeWorkout } from "../src/backend/actions/describe.ts";
import { proposeWeek } from "../src/backend/actions/week.ts";
import { sportBrief } from "../src/backend/brief.ts";
import { workoutLayer } from "../src/backend/calendar-layer.ts";
import { sportCommands } from "../src/backend/commands.ts";
import { sportCounter } from "../src/backend/counter.ts";
import { sportDataExport } from "../src/backend/data-export.ts";
import { sportExports } from "../src/backend/exports.ts";
import { exerciseScreen, journalScreen, progressScreen } from "../src/backend/overview.ts";
import { STATUS } from "../src/backend/routes/answer.ts";
import { sportRoutes } from "../src/backend/routes/routes.ts";
import { sportViews } from "../src/backend/views.ts";
import { weekPlanEntity } from "../src/backend/week-plan.ts";
import {
  ExerciseDetailSchema,
  JournalSchema,
  ProgramsSchema,
  ProgressSchema,
  ProposalSchema,
} from "../src/shared/contract.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { NOW, type World, world } from "./support/setup.ts";

let database: Database;

beforeAll(async () => {
  database = await startDatabase();
}, 120_000);

afterAll(async () => database.stop());

const squat = (weight: number, date?: string) => ({
  ...(date && { date }),
  exercises: [{ name: "присед", sets: [{ count: 5, reps: 5, weight }] }],
});

const ProgramAnswer = z.object({ id: z.string(), days: z.array(z.object({ key: z.string() })) });

const journal = (hub: World) => hub.services.workouts.list(hub.owner.userId);

const caller = (hub: World, name = "mosaic.acme") => ({
  userId: hub.owner.userId,
  caller: name,
  timeZone: hub.owner.timeZone,
  locale: "ru",
});

describe("the journal", () => {
  test("knows one exercise by its many names and notes a record", async () => {
    const hub = world(database);
    await hub.call("sport.log_workout", squat(80, "2026-11-26"));
    const second = await hub.call("sport.log_workout", {
      exercises: [{ name: "Приседания", sets: [{ reps: 5, weight: 85 }] }],
    });
    expect(second).toMatchObject({ date: "2026-12-03", kind: "strength", status: "done" });
    expect(second).toHaveProperty("newRecords");
    expect(await hub.services.exercises.list(hub.owner.userId)).toHaveLength(1);
    const screen = await exerciseScreen(hub.services, hub.owner, "приседания");
    ExerciseDetailSchema.parse(screen);
    expect(screen.series.find((item) => item.metric === "weight")?.points).toHaveLength(2);
  });

  test("changes, and takes the change back", async () => {
    const hub = world(database);
    const created = { title: "Утро", ...squat(60) };
    await hub.call("sport.save_workout", created);
    const [workout] = await journal(hub);
    const change = { id: workout?.id, exercises: [{ name: "Планка", sets: [{ seconds: 60 }] }] };
    await hub.call("sport.save_workout", change);
    expect((await journal(hub))[0]?.entries.map((entry) => entry.name)).toEqual(["Планка"]);
    await hub.undo("sport.save_workout", change);
    expect((await journal(hub))[0]?.entries[0]?.sets).toHaveLength(5);
    await hub.undo("sport.save_workout", created);
    expect(await journal(hub)).toEqual([]);
  });

  test("takes a change back after the programme it came from was deleted", async () => {
    const hub = world(database);
    const saved = await hub.call("sport.save_program", { name: "Acme", days: [{ name: "А" }] });
    const { id, days } = ProgramAnswer.parse(saved);
    const program = { id, day: days[0]?.key };
    await hub.call("sport.save_workout", { date: "2026-12-03", status: "planned", program });
    const [planned] = await journal(hub);
    expect(planned).toMatchObject({ status: "planned", minutes: 60, programId: id });
    await hub.call("sport.complete_workout", { id: planned?.id });
    await hub.call("sport.remove_program", { id });
    await hub.undo("sport.complete_workout", { id: planned?.id });
    expect((await journal(hub))[0]).toMatchObject({ status: "planned", programId: null });
  });

  test("names the records of an exercise done twice in one workout once", async () => {
    const hub = world(database);
    await hub.call("sport.log_workout", squat(80, "2026-11-26"));
    const [set] = squat(90).exercises;
    await hub.call("sport.log_workout", { exercises: [set, set] });
    const { history } = await journalScreen(hub.services, hub.owner, {});
    expect(history[0]?.exercises.map((item) => item.records.length > 0)).toEqual([true, false]);
  });

  test("refuses in a way the hub can word", async () => {
    const hub = world(database);
    const refusal = hub.call("sport.workout", { id: crypto.randomUUID() }).catch(thrownModuleError);
    expect(await refusal).toMatchObject({ code: "SPORT_NOT_FOUND" });
    const { errors } = ManifestSchema.parse(manifest);
    const declared = Object.entries(errors).map(([code, { status }]) => [code, status]);
    expect(Object.fromEntries(declared)).toEqual(STATUS);
  });

  test("refuses a done workout of a day to come", async () => {
    const hub = world(database);
    const early = { date: "2026-12-10", status: "done", title: "Рано" };
    expect(hub.call("sport.log_workout", early)).rejects.toThrow("SPORT_FUTURE_DONE");
  });

  test("keeps owners apart", async () => {
    const first = world(database);
    const second = world(database);
    await first.call("sport.log_workout", squat(80));
    const [workout] = await journal(first);
    expect(await journal(second)).toEqual([]);
    expect(second.call("sport.workout", { id: workout?.id })).rejects.toThrow("SPORT_NOT_FOUND");
  });

  test("merges two names, the old one still finds the exercise", async () => {
    const hub = world(database);
    await hub.call("sport.log_workout", squat(80));
    await hub.call("sport.log_workout", {
      exercises: [{ name: "Присед с паузой", sets: [{ reps: 3, weight: 70 }] }],
    });
    await hub.call("sport.merge_exercises", { from: "Присед с паузой", into: "Приседания" });
    await hub.call("sport.log_workout", {
      exercises: [{ name: "присед с паузой", sets: [{ reps: 3, weight: 75 }] }],
    });
    const screen = await progressScreen(hub.services, hub.owner);
    ProgressSchema.parse(screen);
    expect(screen.exercises.map((item) => [item.name, item.sessions])).toEqual([["Приседания", 3]]);
  });
});

describe("the plan", () => {
  const program = {
    name: "Acme 2x",
    days: [
      {
        name: "День А",
        exercises: [{ name: "присед", sets: [{ count: 3, reps: 5, weight: 80 }] }],
      },
      { name: "День Б", minutes: 45, exercises: [{ name: "бег", sets: [{ distance: 3000 }] }] },
    ],
  };

  test("goes into free time, waits as a draft and is written once", async () => {
    const hub = world(database);
    await hub.call("sport.save_program", program);
    hub.calendar.slots = ["04", "05", "07", "09"].map((day) => ({
      start: `2026-12-${day}T15:00:00.000Z`,
      end: `2026-12-${day}T19:00:00.000Z`,
    }));
    await hub.call("sport.propose_week", {});
    expect(hub.drafts).toHaveLength(1);
    const proposal = await proposeWeek(hub.services, hub.owner, {});
    ProposalSchema.parse(proposal);
    expect(proposal.sessions.map((item) => item.time)).toEqual(["18:00", "18:00"]);
    expect(proposal.sessions.map((item) => item.kind).toSorted()).toEqual(["run", "strength"]);

    const accept = { sessions: proposal.sessions };
    expect(await hub.call("sport.accept_week", accept)).toMatchObject({ planned: 2 });
    expect(await hub.call("sport.accept_week", accept)).toMatchObject({ planned: 0 });
    const planned = await journal(hub);
    expect(planned.map((item) => item.status)).toEqual(["planned", "planned"]);
    expect(planned.flatMap((item) => item.entries)).not.toEqual([]);
    expect((await proposeWeek(hub.services, hub.owner, {})).sessions).toEqual([]);
  });

  test("a programme that took the place of another gives it back on undo", async () => {
    const hub = world(database);
    await hub.call("sport.save_program", program);
    const next = { ...program, name: "Acme 3x", active: true };
    await hub.call("sport.save_program", next);
    await hub.undo("sport.save_program", next);
    const left = await hub.services.programs.list(hub.owner.userId);
    expect(left.map(({ name, active }) => [name, active])).toEqual([["Acme 2x", true]]);
  });

  test("stretched to midnight on the calendar lasts until midnight", async () => {
    const hub = world(database);
    await hub.call("sport.log_workout", { date: "2026-12-04", time: "22:00", title: "Зал" });
    const [workout] = await journal(hub);
    await workoutLayer(hub.services).resize?.({
      userId: hub.owner.userId,
      itemId: workout?.id ?? "",
      timeZone: hub.owner.timeZone,
      start: "2026-12-04T22:00",
      end: "2026-12-05T00:00",
      allDay: false,
    });
    expect((await journal(hub))[0]?.minutes).toBe(120);
  });

  test("a saved draft writes the sessions, and a broken calendar promises no time", async () => {
    const hub = world(database);
    hub.calendar.broken = true;
    const proposal = await proposeWeek(hub.services, hub.owner, { sessions: 2 });
    expect(proposal.calendarRead).toBe(false);
    expect(proposal.sessions.map((item) => item.time)).toEqual([null, null]);
    const db = hub.hub.db<import("../src/backend/db.ts").SportDb>();
    await db
      .transaction()
      .execute((tx) =>
        weekPlanEntity(hub.services).commit(
          hub.owner,
          { from: proposal.from, sessions: proposal.sessions },
          tx,
        ),
      );
    expect(await journal(hub)).toHaveLength(2);
  });

  test("shows on the calendar, is ticked off there and counted when forgotten", async () => {
    const hub = world(database);
    await hub.call("sport.log_workout", { date: "2026-12-04", time: "18:00", title: "Зал" });
    const layer = workoutLayer(hub.services);
    const range = {
      userId: hub.owner.userId,
      from: "2026-11-30T00:00:00.000Z",
      to: "2026-12-07T00:00:00.000Z",
      timeZone: hub.owner.timeZone,
      locale: "ru",
    };
    const [item] = await layer.load(range);
    expect(item).toMatchObject({ start: "2026-12-04T18:00", end: "2026-12-04T18:45", done: false });
    const change = { userId: hub.owner.userId, itemId: item?.id ?? "", timeZone: "Europe/Moscow" };
    await layer.move?.({
      ...change,
      start: "2026-12-02T10:00",
      end: "2026-12-02T11:00",
      allDay: false,
    });
    const asked = { userId: hub.owner.userId, date: "2026-12-03", timeZone: "Europe/Moscow" };
    expect(await sportCounter(hub.services)(asked)).toBe(1);
    const brief = await sportBrief(hub.services)({ ...asked, edition: "morning", locale: "ru" });
    expect(brief[0]?.lines).toEqual(["Не отмечено прошлых тренировок: 1"]);
    await layer.complete?.({ ...change, done: true });
    expect(await sportCounter(hub.services)(asked)).toBe(0);
    expect((await journal(hub))[0]?.status).toBe("done");
  });
});

describe("what others get", () => {
  test("workouts, the load of a day, and a workout of their own under their key", async () => {
    const hub = world(database);
    const exports = sportExports(hub.services);
    const args = { key: "visit-1", ...squat(80) };
    const first = await exports["addWorkout"]?.(args, caller(hub));
    const again = await exports["addWorkout"]?.(args, caller(hub));
    expect([first, again]).toMatchObject([{ created: true }, { created: false }]);
    const period = { from: "2026-12-02", to: "2026-12-03" };
    expect(await exports["workouts"]?.(period, caller(hub))).toMatchObject({
      workouts: [{ date: "2026-12-03", tonnage: 2000, minutes: 15, estimated: true }],
    });
    expect(await exports["dayLoad"]?.(period, caller(hub))).toMatchObject({
      days: [{ level: "rest" }, { workouts: 1, load: 90, level: "light" }],
    });
    const other = caller(hub, "mosaic.other");
    expect(await exports["removeWorkout"]?.({ key: "visit-1" }, other)).toEqual({ removed: false });
    expect(await exports["removeWorkout"]?.({ key: "visit-1" }, caller(hub))).toEqual({
      removed: true,
    });
  });

  test("reads words for another package without a model and writes nothing", async () => {
    const hub = world(database);
    const exports = sportExports(hub.services);
    const read = await exports["readWorkout"]?.({ text: "вчера присед 5 по 5 на 80" }, caller(hub));
    expect(read).toMatchObject({
      workout: { date: "2026-12-02", exercises: [{ name: expect.any(String) }] },
      unparsed: [],
    });
    expect(hub.asked).toEqual([]);
    expect(await journal(hub)).toEqual([]);
  });

  test("the export of all data keeps formulas out of the table", async () => {
    const hub = world(database);
    await hub.call("sport.log_workout", { title: "=1+1", date: "2026-12-05", time: "10:00" });
    const found = await sportDataExport(hub.services)(hub.owner);
    DataExportSchema.parse(found);
    expect(found.files?.[0]?.content).toContain("'=1+1");
    expect(found.calendar).toMatchObject([{ start: "2026-12-05T10:00", end: "2026-12-05T10:45" }]);
  });
});

describe("without a model and with one", () => {
  test("the code reads the phrase and asks nobody", async () => {
    const hub = world(database);
    const found = await describeWorkout(hub.services, hub.owner, "присед 5 по 5 на 80");
    expect(found).toMatchObject({ usedModel: false, unparsed: [] });
    expect(hub.asked).toEqual([]);
  });

  test("what it cannot read goes to the model, and stays with the owner when there is none", async () => {
    const hub = world(database);
    const text = "присед 5 по 5 на 80, что-то странное";
    expect(await describeWorkout(hub.services, hub.owner, text)).toMatchObject({
      usedModel: false,
      unparsed: ["что-то странное"],
    });
    hub.model.answer = '```json\n{"exercises":[{"name":"Приседания","sets":[{"reps":5}]}]}\n```';
    expect(await describeWorkout(hub.services, hub.owner, text)).toMatchObject({ usedModel: true });
    hub.model.answer = null;
    expect(describeWorkout(hub.services, hub.owner, "абракадабра")).rejects.toThrow(
      "SPORT_NOT_UNDERSTOOD",
    );
  });

  test("the bot command becomes a call the tool accepts", async () => {
    const hub = world(database);
    const [log] = sportCommands(hub.services);
    const result = await log?.run({ args: "вчера бег 5 км за 30 мин", ctx: hub.owner });
    expect(result).toMatchObject({ tool: "sport.log_workout" });
    if (result && "tool" in result) await hub.call(result.tool, result.input);
    expect((await journal(hub))[0]).toMatchObject({ date: "2026-12-02", kind: "run" });
  });
});

describe("the screens and views", () => {
  test("routes answer in the shapes of the contract", async () => {
    const hub = world(database);
    await hub.call("sport.log_workout", squat(80));
    await hub.call("sport.save_program", { name: "Acme", days: [{ name: "A" }] });
    JournalSchema.parse(await journalScreen(hub.services, hub.owner, {}));
    const request = { ...hub.owner, body: null, path: "", method: "GET" };
    const programs = sportRoutes(hub.services).find((item) => item.path === "/programs");
    ProgramsSchema.parse((await programs?.handler({ ...request, query: {} }))?.body);
    const one = sportRoutes(hub.services).find((item) => item.path === "/workout");
    const missing = await one?.handler({ ...request, query: { id: crypto.randomUUID() } });
    expect(missing).toMatchObject({ status: 404, body: { code: "SPORT_NOT_FOUND" } });
  });

  test("every view draws", async () => {
    const hub = world(database);
    await hub.call("sport.log_workout", squat(80));
    for (const view of sportViews(hub.services)) {
      const params = view.params.parse(view.id === "sport.progress" ? { exercise: "присед" } : {});
      const data = await view.load({ params, ctx: hub.owner });
      expect(view.render(data, (key) => key).type).toBe("card");
    }
    expect(NOW.getUTCDay()).toBe(4);
  });
});
