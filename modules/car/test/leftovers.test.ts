import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { z } from "zod";
import { syncHubReminders } from "../src/backend/actions/hub-reminders.ts";
import { carDataExport } from "../src/backend/data-export.ts";
import { TiresData } from "../src/shared/contract.ts";
import { InsuranceData } from "../src/shared/insurance-contract.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { chatFile } from "./support/fake-hub.ts";
import { idOf, type World, world } from "./support/setup.ts";

let database: Database;
beforeAll(async () => {
  database = await startDatabase();
}, 120_000);
afterAll(() => database.stop());

const Reminded = z.object({ reminderId: z.string() });

const garage = async (hub: World): Promise<string> => {
  await hub.call("car.save_car", { name: "Acme Roadster", tankLiters: 50, odometer: 50_000 });
  return (await hub.save()).id;
};

const sync = (hub: World) => syncHubReminders(hub.services, hub.owner);

const overdue = async (hub: World): Promise<string> => {
  const { reminderId } = Reminded.parse(
    await hub.call("car.save_reminder", { title: "Антифриз", intervalKm: 1000 }),
  );
  await hub.call("car.add_mileage", { odometer: 52_000 });
  await hub.save();
  return reminderId;
};

const reminderOf = async (hub: World, id: string) => {
  const found = await hub.services.reminders.byId(hub.owner.userId, id);
  if (!found) throw new Error("no reminder");
  return found;
};

describe("snoozing a maintenance reminder", () => {
  test("keeps it quiet until the morning of the chosen day and undo brings it back", async () => {
    const hub = world(database);
    await garage(hub);
    const id = await overdue(hub);
    await sync(hub);
    expect(hub.reminders.map((item) => item.at)).toEqual(["2026-12-03T09:02"]);

    await hub.call("car.snooze_reminder", { id, days: 7 });
    expect((await reminderOf(hub, id)).snoozedUntil).toBe("2026-12-10");
    expect(await hub.call("car.reminders", {})).toMatchObject({
      reminders: [{ state: "overdue", snoozedUntil: "2026-12-10" }],
    });
    await sync(hub);
    expect(hub.reminders.map((item) => item.at)).toEqual(["2026-12-10T10:00"]);

    await hub.undo("car.snooze_reminder", { id, days: 7 });
    expect((await reminderOf(hub, id)).snoozedUntil).toBeNull();
  });

  test("after the day the reminder speaks as before", async () => {
    const hub = world(database);
    await garage(hub);
    const id = await overdue(hub);
    await hub.call("car.snooze_reminder", { id, days: 14 });
    await sync(hub);
    hub.clock.now = new Date("2026-12-18T06:00:00Z");
    await sync(hub);
    expect(hub.reminders.map((item) => item.at)).toEqual(["2026-12-18T09:02"]);
    expect(await hub.call("car.reminders", {})).toMatchObject({
      reminders: [{ snoozedUntil: null }],
    });
  });

  test("moves a due day that is near, leaves a far one and a calm reminder alone", async () => {
    const hub = world(database);
    await garage(hub);
    const near = Reminded.parse(
      await hub.call("car.save_reminder", {
        title: "Свечи",
        intervalMonths: 1,
        lastDoneOn: "2026-11-10",
      }),
    ).reminderId;
    const far = Reminded.parse(
      await hub.call("car.save_reminder", { title: "Тормоза", intervalMonths: 24 }),
    ).reminderId;
    const calm = Reminded.parse(
      await hub.call("car.save_reminder", { title: "Масло", intervalKm: 10_000 }),
    ).reminderId;
    for (const id of [near, far, calm]) await hub.call("car.snooze_reminder", { id, days: 30 });
    await sync(hub);
    const held = hub.reminders.map((item) => [item.text.split(" - ")[1], item.at]);
    expect(held.toSorted((a, b) => String(a[1]).localeCompare(String(b[1])))).toEqual([
      ["Свечи", "2027-01-02T10:00"],
      ["Тормоза", "2028-12-03T10:00"],
    ]);
  });

  test("done today ends a snooze, only 7, 14 or 30 days are taken", async () => {
    const hub = world(database);
    await garage(hub);
    const id = await overdue(hub);
    await hub.call("car.snooze_reminder", { id, days: 30 });
    await hub.call("car.complete_reminder", { id });
    expect((await reminderOf(hub, id)).snoozedUntil).toBeNull();
    await expect(hub.call("car.snooze_reminder", { id, days: 5 })).rejects.toThrow();
    const route = await hub.request("POST", "/reminder/snooze", { id, days: 14 });
    expect(route.status).toBe(200);
    expect((await reminderOf(hub, id)).snoozedUntil).toBe("2026-12-17");
    expect(hub.published).toContain("car.changed");
  });
});

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00]).toString("base64");

const policyOf = async (hub: World): Promise<string> => {
  await hub.call("car.add_policy", {
    kind: "osago",
    insurer: "Acme Insurance",
    startsOn: "2026-06-01",
    premium: 9000,
    unlimitedDrivers: true,
  });
  return (await hub.save()).id;
};

const shown = async (hub: World) =>
  InsuranceData.parse((await hub.request("GET", "/insurance", {})).body).osago;

describe("the file of a policy", () => {
  test("is attached on the screen, opened by its link and removed without the policy", async () => {
    const hub = world(database);
    await garage(hub);
    const id = await policyOf(hub);
    const upload = { id, name: "policy.png", mime: "image/png", data: png };
    hub.outside.filesAllowed = false;
    expect(await hub.request("POST", "/policy/file", upload)).toMatchObject({
      status: 403,
      body: { code: "CAR_FILES_NOT_ALLOWED" },
    });
    hub.outside.filesAllowed = true;
    expect((await hub.request("POST", "/policy/file", upload)).status).toBe(200);
    const [file] = (await shown(hub))?.files ?? [];
    expect(file).toMatchObject({ name: "policy.png", mime: "image/png" });
    expect(file?.path).toStartWith("/api/artifacts/");

    expect((await hub.request("POST", "/file/remove", { fileId: file?.id })).status).toBe(200);
    expect((await shown(hub))?.files).toEqual([]);
    expect((await shown(hub))?.id).toBe(id);
  });

  test("takes a photo or a PDF only and no more than five", async () => {
    const hub = world(database);
    await garage(hub);
    const id = await policyOf(hub);
    const text = { id, name: "a.txt", mime: "text/plain", data: btoa("hello") };
    expect(await hub.request("POST", "/policy/file", text)).toMatchObject({
      body: { code: "CAR_FILE_MISSING" },
    });
    const upload = { id, name: "p.png", mime: "image/png", data: png };
    for (let page = 0; page < 5; page++) await hub.request("POST", "/policy/file", upload);
    expect(await hub.request("POST", "/policy/file", upload)).toMatchObject({
      body: { code: "CAR_LIMIT_REACHED" },
    });
  });

  test("comes from the chat by a tool, undo and deleting the policy release it", async () => {
    const hub = world(database);
    await garage(hub);
    const id = await policyOf(hub);
    const file = chatFile("policy.pdf", "application/pdf");
    hub.sent.push(file);
    const input = { id, attachmentId: file.id };
    await hub.call("car.attach_policy", input);
    expect((await shown(hub))?.files).toMatchObject([{ name: "policy.pdf" }]);
    await hub.undo("car.attach_policy", input);
    expect((await shown(hub))?.files).toEqual([]);
    expect(hub.released).toContain(file.id);

    hub.released.length = 0;
    await hub.call("car.attach_policy", input);
    await hub.call("car.remove_policy", { id });
    expect(hub.released).toContain(file.id);
  });

  test("goes into the export of the data with its policy", async () => {
    const hub = world(database);
    await garage(hub);
    const id = await policyOf(hub);
    await hub.request("POST", "/policy/file", { id, name: "p.png", mime: "image/png", data: png });
    const exported = await carDataExport(hub.services)(hub.owner);
    const Files = z.array(z.object({ name: z.string() }));
    const Exported = z.object({
      cars: z.array(z.object({ policies: z.array(z.object({ files: Files })) })),
    });
    const { cars } = Exported.parse(exported.data);
    expect(cars[0]?.policies[0]?.files).toEqual([{ name: "p.png" }]);
  });
});

describe("the day a set of tyres was put on", () => {
  const winter = async (hub: World) => {
    const car = await garage(hub);
    await hub.call("car.add_tire_swap", { season: "winter", odometer: 50_000, date: "2026-11-02" });
    await hub.save();
    const [set] = await hub.services.tires.sets(hub.owner.userId, car);
    return { car, set: set?.id ?? "" };
  };
  const view = async (hub: World) => TiresData.parse((await hub.request("GET", "/tires", {})).body);

  test("is shown for the set on the car and for no other", async () => {
    const hub = world(database);
    await winter(hub);
    expect((await view(hub)).sets).toMatchObject([{ status: "mounted", mountedOn: "2026-11-02" }]);
    await hub.call("car.add_tire_swap", { season: "summer", odometer: 51_000 });
    await hub.save();
    expect((await view(hub)).sets).toMatchObject([
      { season: "summer", mountedOn: "2026-12-03" },
      { season: "winter", status: "stored", mountedOn: null },
    ]);
  });

  test("is changed with the set, undo puts the old day back, the future is refused", async () => {
    const hub = world(database);
    const { set } = await winter(hub);
    const change = { id: set, mountedOn: "2026-10-20" };
    await hub.call("car.save_tire_set", change);
    expect((await view(hub)).sets[0]?.mountedOn).toBe("2026-10-20");
    await hub.undo("car.save_tire_set", change);
    expect((await view(hub)).sets[0]?.mountedOn).toBe("2026-11-02");
    expect(
      await hub.request("POST", "/tireset", { id: set, mountedOn: "2026-12-04" }),
    ).toMatchObject({ body: { code: "CAR_BAD_DATE" } });
    expect(idOf((await hub.request("POST", "/tireset", { id: set, note: "a" })).body)).toBe(set);
    expect((await view(hub)).sets[0]?.mountedOn).toBe("2026-11-02");
  });
});
