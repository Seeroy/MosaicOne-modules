import { ManifestSchema, thrownModuleError } from "@mosaic/sdk";
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { z } from "zod";
import manifest from "../mosaic-module.json";
import { STATUS } from "../src/backend/routes/answer.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { CALENDAR } from "./support/fake-hub.ts";
import { type World, world } from "./support/setup.ts";

let database: Database;

beforeAll(async () => {
  database = await startDatabase();
}, 120_000);

afterAll(async () => database.stop());

const HOMEWORK = { subject: "Физика", text: "задачи 4-7" };

const subjects = async (hub: World): Promise<string[]> =>
  (await hub.services.subjects.list(hub.owner.userId)).map((subject) => subject.name);

const idOf = (answer: unknown): string => z.object({ id: z.string() }).parse(answer).id;

describe("undo", () => {
  test("takes away the subject a homework made, unless it got more since", async () => {
    const hub = world(database);
    await hub.call("study.add_homework", HOMEWORK);
    await hub.undo("study.add_homework", HOMEWORK);
    expect(await subjects(hub)).toEqual([]);

    await hub.call("study.add_homework", HOMEWORK);
    await hub.call("study.add_labs", { subject: "Физика", count: 7 });
    await hub.undo("study.add_homework", HOMEWORK);
    expect(await subjects(hub)).toEqual(["Физика"]);
    expect(await hub.services.labs.list(hub.owner.userId)).toHaveLength(7);
  });

  test("puts the calendar of lessons back, and none when it is gone", async () => {
    const hub = world(database);
    const chosen = () => hub.services.lessons.calendar(hub.owner.userId);
    await hub.call("study.set_calendar", { calendarId: CALENDAR });
    await hub.undo("study.set_calendar", { calendarId: CALENDAR });
    expect(await chosen()).toBeNull();

    await hub.call("study.set_calendar", { calendarId: CALENDAR });
    await hub.call("study.set_calendar", { calendarId: null });
    hub.calendars.length = 0;
    await hub.undo("study.set_calendar", { calendarId: null });
    expect(await chosen()).toBeNull();
  });

  test("hangs a file back only where there still is something to hang it on", async () => {
    const hub = world(database);
    const to = idOf(await hub.call("study.add_homework", HOMEWORK));
    await hub.call("study.attach_files", {
      to,
      files: [{ artifactId: crypto.randomUUID(), name: "photo.png" }],
    });
    const [file] = await hub.services.files.list(hub.owner.userId);
    await hub.call("study.detach_file", { id: file?.id });
    await hub.call("study.remove_homework", { id: to });
    const refusal = hub.undo("study.detach_file", { id: file?.id }).catch(thrownModuleError);
    expect(await refusal).toMatchObject({ code: "STUDY_NOT_FOUND" });
  });
});

describe("a tool", () => {
  test("refuses in a way the hub can word", async () => {
    const hub = world(database);
    const refusal = hub.call("study.save_subject", { name: "???" }).catch(thrownModuleError);
    expect(await refusal).toMatchObject({ code: "STUDY_INVALID" });
    const { errors } = ManifestSchema.parse(manifest);
    const declared = Object.entries(errors).map(([code, { status }]) => [code, status]);
    expect(Object.fromEntries(declared)).toEqual(STATUS);
  });

  test("numbers new labs past the ones there are", async () => {
    const hub = world(database);
    await hub.call("study.add_labs", { subject: "Физика", count: 3 });
    const [, second] = await hub.services.labs.list(hub.owner.userId);
    await hub.call("study.remove_lab", { id: second?.id });
    await hub.call("study.add_labs", { subject: "Физика", count: 1 });
    const labs = await hub.services.labs.list(hub.owner.userId);
    expect(labs.map((lab) => lab.title)).toEqual([
      "Лабораторная 1",
      "Лабораторная 3",
      "Лабораторная 4",
    ]);
  });

  test("told a kind of lesson makes dated homework wait for that lesson", async () => {
    const hub = world(database);
    const dated = { ...HOMEWORK, date: "2026-11-20" };
    const id = idOf(await hub.call("study.add_homework", dated));
    const changed = await hub.call("study.update_homework", { id, lessonKind: "lab" });
    expect(changed).toMatchObject({ mode: "next_lesson" });
  });
});
