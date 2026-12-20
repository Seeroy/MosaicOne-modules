import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { addHomework, resolvedHomework, setHomeworkDone } from "../src/backend/actions/homework.ts";
import { addLabs, setLab } from "../src/backend/actions/labs.ts";
import { chooseCalendar } from "../src/backend/actions/lessons.ts";
import { mergeSubjects, saveSubject } from "../src/backend/actions/subjects.ts";
import { finishUpload, putPiece, startUpload } from "../src/backend/actions/uploads.ts";
import { studyBrief } from "../src/backend/brief.ts";
import { deadlineLayer } from "../src/backend/calendar-layer.ts";
import { studyExports } from "../src/backend/exports.ts";
import { agendaScreen, subjectScreen } from "../src/backend/overview.ts";
import { remindOfTomorrow } from "../src/backend/reminder.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { CALENDAR } from "./support/fake-hub.ts";
import { type World, world } from "./support/setup.ts";

let database: Database;

beforeAll(async () => {
  database = await startDatabase();
}, 120_000);

afterAll(async () => database.stop());

const push = (hub: World, dates: string[], from = "2026-11-01") =>
  studyExports(hub.services)["syncSchedule"]?.(
    {
      label: "Acme timetable",
      from,
      subjects: [{ key: "physics", name: "Физика", teacher: "A. Teacher" }],
      lessons: dates.map((date) => ({
        subject: "physics",
        date,
        start: "10:00",
        kind: "practice",
      })),
    },
    { userId: hub.owner.userId, caller: "mosaic.acme", timeZone: "Europe/Moscow", locale: "ru" },
  );

const homework = (hub: World) =>
  addHomework(hub.services, hub.owner, { subject: "физика", text: "задачи 4–7" });

describe("homework for the next class", () => {
  test("waits, attaches when a class appears and moves with the schedule", async () => {
    const hub = world(database);
    const { id, subject, created } = await homework(hub);
    expect([subject.name, created]).toEqual(["Физика", true]);
    expect((await resolvedHomework(hub.services, hub.owner, id)).due).toBeNull();

    await push(hub, ["2026-11-10", "2026-11-13"]);
    expect((await resolvedHomework(hub.services, hub.owner, id)).due?.date).toBe("2026-11-13");

    await push(hub, ["2026-11-16"]);
    expect((await resolvedHomework(hub.services, hub.owner, id)).due?.date).toBe("2026-11-16");
  });

  test("keeps the date it had once done", async () => {
    const hub = world(database);
    const { id } = await homework(hub);
    await push(hub, ["2026-11-13"]);
    await setHomeworkDone(hub.services, hub.owner, id, true);
    await push(hub, ["2026-11-20"]);
    expect((await resolvedHomework(hub.services, hub.owner, id)).due?.date).toBe("2026-11-13");
  });

  test("reads the chosen calendar at the moment of asking", async () => {
    const hub = world(database);
    const { id } = await homework(hub);
    await chooseCalendar(hub.services, hub.owner.userId, CALENDAR);
    hub.events.push({
      eventId: "e1",
      calendarId: CALENDAR,
      title: "Физика (практика)",
      location: "",
      allDay: false,
      start: "2026-11-12T07:00:00.000Z",
      end: "2026-11-12T08:30:00.000Z",
      timeZone: "Europe/Moscow",
      startsAt: "2026-11-12T07:00:00.000Z",
      endsAt: "2026-11-12T08:30:00.000Z",
      busy: true,
      ref: null,
    });
    expect((await resolvedHomework(hub.services, hub.owner, id)).due).toMatchObject({
      date: "2026-11-12",
      time: "10:00",
    });
  });
});

describe("pushed schedules", () => {
  test("keep their link to a subject the owner renamed or merged", async () => {
    const hub = world(database);
    await push(hub, ["2026-11-13"]);
    const [first] = await hub.services.subjects.list(hub.owner.userId);
    if (!first) throw new Error("no subject");
    await saveSubject(hub.services, hub.owner.userId, { id: first.id, name: "Общая физика" });
    await push(hub, ["2026-11-14"]);
    expect(await hub.services.subjects.list(hub.owner.userId)).toHaveLength(1);

    await saveSubject(hub.services, hub.owner.userId, { name: "Механика" });
    await mergeSubjects(hub.services, hub.owner.userId, "Общая физика", "Механика");
    await push(hub, ["2026-11-15"]);
    const subjects = await hub.services.subjects.list(hub.owner.userId);
    expect(subjects.map((subject) => subject.name)).toEqual(["Механика"]);
    const detail = await subjectScreen(hub.services, hub.owner, subjects[0]?.id ?? "");
    expect(detail.lessons.map((lesson) => lesson.date)).toEqual(["2026-11-15"]);
  });

  test("leave the days before their window alone and can be removed", async () => {
    const hub = world(database);
    await push(hub, ["2026-11-02", "2026-11-13"]);
    await push(hub, ["2026-11-20"], "2026-11-10");
    const [source] = await hub.services.lessons.sources(hub.owner.userId);
    expect(source?.lessons).toBe(2);
    await studyExports(hub.services)["removeSchedule"]?.(
      {},
      { userId: hub.owner.userId, caller: "mosaic.acme", timeZone: "Europe/Moscow", locale: "ru" },
    );
    expect(await hub.services.lessons.sources(hub.owner.userId)).toEqual([]);
  });

  test("are refused when a lesson names no subject of the push", async () => {
    const hub = world(database);
    const call = studyExports(hub.services)["syncSchedule"]?.(
      {
        label: "Acme",
        from: "2026-11-01",
        subjects: [],
        lessons: [{ subject: "x", date: "2026-11-02" }],
      },
      { userId: hub.owner.userId, caller: "mosaic.acme", timeZone: "Europe/Moscow", locale: "ru" },
    );
    await expect(Promise.resolve(call)).rejects.toThrow("unknown subject");
  });
});

describe("what the owner is told", () => {
  test("the evening before, the morning and the calendar", async () => {
    const hub = world(database);
    await addHomework(hub.services, hub.owner, {
      subject: "История",
      text: "эссе",
      date: "2026-11-11",
    });
    const { labs } = await addLabs(hub.services, hub.owner, { subject: "Физика", count: 2 });
    expect(labs.map((lab) => lab.title)).toEqual(["Лабораторная 1", "Лабораторная 2"]);
    await setLab(hub.services, hub.owner, { id: labs[0]?.id ?? "", status: "rework" });

    expect(await remindOfTomorrow(hub.services, hub.owner)).toEqual({ sent: true });
    expect(hub.notices[0]?.body).toContain("История · эссе");

    const brief = await studyBrief(hub.services)({
      ...hub.owner,
      edition: "morning",
      date: "2026-11-10",
    });
    expect(brief[0]?.lines[0]).toBe("Долгов: 1");

    const layer = deadlineLayer(hub.services);
    const items = await layer.load({
      ...hub.owner,
      from: "2026-11-09T00:00:00.000Z",
      to: "2026-11-20T00:00:00.000Z",
    });
    expect(items.map((item) => item.start)).toEqual(["2026-11-11"]);
    await layer.complete?.({ ...hub.owner, itemId: items[0]?.id ?? "", done: true });
    expect((await agendaScreen(hub.services, hub.owner)).done).toHaveLength(1);
  });

  test("a long evening fits into one notice", async () => {
    const hub = world(database);
    for (let n = 1; n <= 12; n += 1) {
      const subject = `Предмет ${n} ${"а".repeat(100)}`;
      const text = "задачи ".repeat(250);
      await addHomework(hub.services, hub.owner, { subject, text, date: "2026-11-11" });
    }
    await remindOfTomorrow(hub.services, hub.owner);
    const [notice] = hub.notices;
    expect(notice?.title.length).toBeLessThanOrEqual(300);
    expect(notice?.body?.length).toBeLessThanOrEqual(2000);
    expect(notice?.body).toEndWith("и ещё 4");
  });

  test("the done work starts with what was done last", async () => {
    const hub = world(database);
    const first = await homework(hub);
    const second = await homework(hub);
    await setHomeworkDone(hub.services, hub.owner, second.id, true);
    hub.clock.now = new Date(hub.clock.now.getTime() + 60_000);
    await setHomeworkDone(hub.services, hub.owner, first.id, true);
    const { done } = await agendaScreen(hub.services, hub.owner);
    expect(done.map((item) => item.id)).toEqual([first.id, second.id]);
  });

  test("a lab ticked in the calendar goes back to where it was", async () => {
    const hub = world(database);
    const { labs } = await addLabs(hub.services, hub.owner, {
      subject: "Физика",
      titles: ["Маятник"],
      due: "2026-11-12",
    });
    const id = labs[0]?.id ?? "";
    await setLab(hub.services, hub.owner, { id, status: "in_progress" });
    const complete = deadlineLayer(hub.services).complete;
    await complete?.({ ...hub.owner, itemId: id, done: true });
    await complete?.({ ...hub.owner, itemId: id, done: false });
    expect((await hub.services.labs.get(hub.owner.userId, id))?.status).toBe("in_progress");
  });
});

describe("files", () => {
  test("arrive in pieces and hang on a lab; programs are refused", async () => {
    const hub = world(database);
    const { labs } = await addLabs(hub.services, hub.owner, { subject: "Физика", count: 1 });
    const target = labs[0]?.id ?? "";
    const bytes = new TextEncoder().encode("report");
    const upload = await startUpload(hub.services, hub.owner.userId, {
      target,
      role: "report",
      name: "report.pdf",
      mime: "application/pdf",
      bytes: bytes.byteLength,
    });
    await putPiece(hub.services, upload, 0, bytes);
    await finishUpload(hub.services, hub.owner.userId, upload);
    expect(hub.artifacts[0]).toMatchObject({ kind: "pdf", title: "report.pdf" });
    const files = await hub.services.files.list(hub.owner.userId);
    expect(files.map((file) => [file.labId, file.role])).toEqual([[target, "report"]]);

    await expect(
      startUpload(hub.services, hub.owner.userId, {
        target,
        role: "report",
        name: "setup.exe",
        mime: "",
        bytes: 1,
      }),
    ).rejects.toThrow("STUDY_FILE_BLOCKED");
  });

  test("of another owner cannot be reached", async () => {
    const hub = world(database);
    const other = world(database);
    const { id } = await homework(hub);
    await expect(resolvedHomework(other.services, other.owner, id)).rejects.toThrow("no such");
  });
});
