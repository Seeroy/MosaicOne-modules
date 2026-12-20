import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { addHomework, resolvedHomework, setHomeworkDone } from "../src/backend/actions/homework.ts";
import { addLabs, removeLabs, setLab } from "../src/backend/actions/labs.ts";
import { syncTasks } from "../src/backend/actions/mirror.ts";
import { takeNote } from "../src/backend/actions/note.ts";
import { sendToTasks, takeBackFromTasks } from "../src/backend/actions/task-link.ts";
import { studyCounter } from "../src/backend/counter.ts";
import { linkableStudy } from "../src/backend/linkable.ts";
import { itemWindow } from "../src/backend/overview.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { type World, world } from "./support/setup.ts";

let database: Database;

beforeAll(async () => {
  database = await startDatabase();
}, 120_000);

afterAll(async () => database.stop());

const sync = (hub: World) => syncTasks(hub.services, hub.owner.userId);
const shown = (hub: World) => hub.tasks.of(hub.owner.userId);
const only = (hub: World) => {
  const [task, ...rest] = shown(hub);
  if (!task || rest.length > 0) throw new Error(`one task expected, ${shown(hub).length} there`);
  return task;
};

async function lab(hub: World, due: string | null = "2026-11-20") {
  const added = await addLabs(hub.services, hub.owner, { subject: "Физика", titles: ["Маятник"] });
  const id = added.labs[0]?.id ?? "";
  if (due !== null) await setLab(hub.services, hub.owner, { id, due });
  return id;
}

const statusOf = async (hub: World, id: string) =>
  (await hub.services.labs.get(hub.owner.userId, id))?.status;

describe("labs and homework in tasks", () => {
  test("a lab with a deadline becomes one task, and running again writes nothing", async () => {
    const hub = world(database);
    await lab(hub);
    await sync(hub);
    await Promise.all([sync(hub), sync(hub)]);
    expect(only(hub)).toMatchObject({ title: "Физика: Маятник", dueOn: "2026-11-20", done: false });
    expect(hub.tasks.writes).toBe(1);
    expect(await sync(hub)).toEqual({ status: "done", changed: 0 });
  });

  test("a lab nobody started and without a deadline waits", async () => {
    const hub = world(database);
    const id = await lab(hub, null);
    await sync(hub);
    expect(shown(hub)).toEqual([]);
    await setLab(hub.services, hub.owner, { id, status: "in_progress" });
    await sync(hub);
    expect(only(hub).dueOn).toBeNull();
  });

  test("done and the day travel both ways, a reopened lab returns to its status", async () => {
    const hub = world(database);
    const id = await lab(hub);
    await setLab(hub.services, hub.owner, { id, status: "in_progress" });
    await sync(hub);

    only(hub).done = true;
    await sync(hub);
    expect(await statusOf(hub, id)).toBe("submitted");
    only(hub).done = false;
    await sync(hub);
    expect(await statusOf(hub, id)).toBe("in_progress");

    only(hub).dueOn = "2026-11-25";
    await sync(hub);
    expect((await hub.services.labs.get(hub.owner.userId, id))?.dueOn).toBe("2026-11-25");

    await setLab(hub.services, hub.owner, { id, due: "2026-11-27" });
    await sync(hub);
    expect(only(hub).dueOn).toBe("2026-11-27");
    await setLab(hub.services, hub.owner, { id, status: "submitted" });
    await sync(hub);
    expect(only(hub).done).toBe(true);
  });

  test("a task the owner renamed keeps the name, the study side wins a clash", async () => {
    const hub = world(database);
    const id = await lab(hub);
    await sync(hub);
    only(hub).title = "Сдать маятник";
    only(hub).dueOn = "2026-11-21";
    await setLab(hub.services, hub.owner, { id, due: "2026-11-30" });
    await sync(hub);
    expect(only(hub)).toMatchObject({ title: "Сдать маятник", dueOn: "2026-11-30" });
    await setLab(hub.services, hub.owner, { id, title: "Маятник Обербека" });
    await sync(hub);
    expect(only(hub).title).toBe("Физика: Маятник Обербека");
  });

  test("a deleted task is not made again until asked for, and the asking can be undone", async () => {
    const hub = world(database);
    const id = await lab(hub);
    await sync(hub);
    hub.tasks.drop(hub.owner.userId, only(hub).id);
    await sync(hub);
    await sync(hub);
    expect(shown(hub)).toEqual([]);
    expect((await itemWindow(hub.services, hub.owner, id)).taskLink).toEqual({
      state: "none",
      removed: true,
    });

    const sent = await sendToTasks(hub.services, hub.owner, id);
    expect([sent.created, shown(hub).length]).toEqual([true, 1]);
    await takeBackFromTasks(hub.services, hub.owner.userId, id, sent);
    await sync(hub);
    expect(shown(hub)).toEqual([]);
  });

  test("removing the lab takes the task along", async () => {
    const hub = world(database);
    const id = await lab(hub);
    await sync(hub);
    await removeLabs(hub.services, hub.owner.userId, [id]);
    await sync(hub);
    expect(shown(hub)).toEqual([]);
  });

  test("a day moved in tasks replaces the rule of homework, moving it back restores it", async () => {
    const hub = world(database);
    const { id } = await addHomework(hub.services, hub.owner, {
      subject: "Физика",
      text: "задачи 4–7",
      date: "2026-11-18",
    });
    await sync(hub);
    const read = () => resolvedHomework(hub.services, hub.owner, id);
    only(hub).dueOn = "2026-11-19";
    await sync(hub);
    expect((await read()).dueOn).toBe("2026-11-19");
    only(hub).dueOn = "2026-11-18";
    await sync(hub);
    expect([(await read()).mode, (await read()).dueOn]).toEqual(["date", "2026-11-18"]);

    const next = await addHomework(hub.services, hub.owner, {
      subject: "Физика",
      text: "конспект",
    });
    await sync(hub);
    const task = shown(hub).find((item) => item.ref.id === next.id);
    if (!task) throw new Error("no task");
    task.dueOn = "2026-11-12";
    await sync(hub);
    expect((await resolvedHomework(hub.services, hub.owner, next.id)).mode).toBe("date");
    task.dueOn = null;
    await sync(hub);
    expect((await resolvedHomework(hub.services, hub.owner, next.id)).mode).toBe("next_lesson");

    await setHomeworkDone(hub.services, hub.owner, next.id, true);
    await sync(hub);
    expect(shown(hub).find((item) => item.ref.id === next.id)?.done).toBe(true);
  });

  test("mirrored dated debts are not counted twice", async () => {
    const hub = world(database);
    await lab(hub, "2026-11-01");
    const counted = () => studyCounter(hub.services)({ ...hub.owner, date: "2026-11-10" });
    expect(await counted()).toBe(1);
    await sync(hub);
    expect(await counted()).toBe(0);
    hub.tasks.absent = true;
    expect(await counted()).toBe(1);
  });

  test("with the setting off or without tasks nothing is written or concluded", async () => {
    const hub = world(database);
    const id = await lab(hub);
    hub.settings.set("tasks", false);
    expect(await sync(hub)).toEqual({ status: "off" });
    expect(shown(hub)).toEqual([]);
    expect(sendToTasks(hub.services, hub.owner, id)).rejects.toThrow("STUDY_TASKS_OFF");
    hub.settings.delete("tasks");
    await sync(hub);
    hub.tasks.absent = true;
    expect(await sync(hub)).toEqual({ status: "unavailable" });
    hub.tasks.absent = false;
    await sync(hub);
    expect(shown(hub)).toHaveLength(1);
  });
});

describe("notes and links", () => {
  test("asking twice opens the same note of a lab, a class has one of its own", async () => {
    const hub = world(database);
    const id = await lab(hub);
    const first = await takeNote(hub.services, hub.owner, { id });
    const again = await takeNote(hub.services, hub.owner, { id });
    expect([first.created, again.created, again.id === first.id]).toEqual([true, false, true]);
    const subjectId = (await itemWindow(hub.services, hub.owner, id)).task.subjectId;
    await takeNote(hub.services, hub.owner, { id: subjectId, date: "2026-11-12" });
    expect(hub.notes.rows.map((note) => note.title)).toEqual([
      "Физика: Маятник",
      "Физика, пара 12.11",
    ]);
    hub.notes.absent = true;
    expect((await itemWindow(hub.services, hub.owner, id)).notes).toBeNull();
    expect(takeNote(hub.services, hub.owner, { id })).rejects.toThrow("STUDY_NOTES_UNAVAILABLE");
  });

  test("subjects, labs and homework are found and named for linking", async () => {
    const hub = world(database);
    const id = await lab(hub);
    const kinds = linkableStudy(hub.services);
    const labs = kinds.find((kind) => kind.entity === "lab");
    const who = { userId: hub.owner.userId, locale: "ru", timeZone: "Europe/Moscow" };
    const found = await labs?.search({ ...who, query: "по физике маятник", limit: 5 });
    expect(found?.map((record) => record.id)).toEqual([]);
    expect((await labs?.search({ ...who, query: "маятник", limit: 5 }))?.[0]).toMatchObject({
      id,
      title: "Маятник",
      subtitle: "Физика · к 20.11",
    });
    expect(await labs?.resolve({ ...who, ids: [id, "nonsense"] })).toHaveLength(1);
    const stranger = { ...who, userId: crypto.randomUUID() };
    expect(await labs?.resolve({ ...stranger, ids: [id] })).toEqual([]);
  });
});
