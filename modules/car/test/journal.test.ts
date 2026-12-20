import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { thrownModuleError } from "@mosaic/sdk";
import { z } from "zod";
import { chatFile } from "./support/fake-hub.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { idOf, type World, world } from "./support/setup.ts";

const Reminded = z.object({ reminderId: z.string() });

let database: Database;
beforeAll(async () => {
  database = await startDatabase();
}, 120_000);
afterAll(() => database.stop());

const garage = async (hub: World, name = "Acme Roadster"): Promise<string> => {
  await hub.call("car.save_car", { name, tankLiters: 50, odometer: 50_000, plate: "a 000 aa" });
  return (await hub.save()).id;
};

const fuel = async (hub: World, date: string, odometer: number, liters = 40) => {
  await hub.call("car.add_fuel", { date, odometer, liters, pricePerLiter: 60 });
  return hub.save();
};

describe("the garage", () => {
  test("a car appears only when the draft is saved, the first one is current", async () => {
    const hub = world(database);
    await hub.call("car.save_car", { make: "Acme", model: "Roadster" });
    expect(await hub.services.cars.list(hub.owner.userId)).toEqual([]);
    await hub.save();
    const [car] = await hub.services.cars.list(hub.owner.userId);
    expect(car).toMatchObject({ name: "Acme Roadster", isCurrent: true });
  });

  test("a sold car keeps its journal, takes no records and can come back", async () => {
    const hub = world(database);
    const first = await garage(hub);
    const second = await garage(hub, "Acme Wagon");
    await fuel(hub, "2026-12-01", 50_400);
    const sale = { car: "Acme Roadster", soldOn: "2026-12-02", soldPrice: 900_000 };
    await hub.call("car.archive", sale);
    const sold = await hub.services.cars.byId(hub.owner.userId, first);
    expect(sold).toMatchObject({ isCurrent: false, soldOdometer: 50_400, soldPrice: 90_000_000 });
    expect((await hub.services.cars.byId(hub.owner.userId, second))?.isCurrent).toBe(true);
    expect(await hub.services.entries.journal(hub.owner.userId, first)).toHaveLength(1);
    await expect(
      hub.call("car.add_mileage", { car: first, odometer: 50_500 }),
    ).rejects.toMatchObject({ code: "CAR_ARCHIVED" });

    await hub.undo("car.archive", sale);
    expect(await hub.services.cars.byId(hub.owner.userId, first)).toMatchObject({
      archivedAt: null,
      isCurrent: true,
    });
  });

  test("deleting a car asks with the number of its records", async () => {
    const hub = world(database);
    await garage(hub);
    await fuel(hub, "2026-12-01", 50_400);
    expect(await hub.preview("car.remove_car", { car: "Acme Roadster" })).toMatchObject({
      text: expect.stringContaining("записей: 1"),
    });
    await hub.call("car.remove_car", { car: "Acme Roadster" });
    expect(await hub.services.entries.list(hub.owner.userId, {})).toEqual([]);
  });
});

describe("a fill-up", () => {
  test("goes through a draft that fills in the total and warns of a twin", async () => {
    const hub = world(database);
    const car = await garage(hub);
    const answer = await hub.call("car.add_fuel", {
      odometer: 50_400,
      liters: 40,
      pricePerLiter: 60,
      place: "Лукойл",
    });
    expect(answer).toMatchObject({
      recorded: false,
      duplicate: null,
      offered: { car: "Acme Roadster", cost: 2400, date: "2026-12-03T09:00" },
    });
    expect(await hub.services.entries.journal(hub.owner.userId, car)).toEqual([]);
    const saved = await hub.save();
    expect(await hub.services.entries.byId(hub.owner.userId, saved.id)).toMatchObject({
      cost: 240_000,
      volumeMl: 40_000,
      fullTank: true,
    });

    const again = await hub.call("car.add_fuel", { odometer: 50_400, liters: 40, cost: 2400 });
    expect(again).toMatchObject({ duplicate: { id: saved.id } });
  });

  test("without the odometer or two numbers nothing is offered", async () => {
    const hub = world(database);
    await garage(hub);
    for (const input of [
      { liters: 40, cost: 2400 },
      { odometer: 50_100, cost: 2400 },
    ]) {
      await expect(hub.call("car.add_fuel", input)).rejects.toMatchObject({
        code: "CAR_MISSING_VALUE",
      });
    }
  });

  test("statistics count consumption between full tanks", async () => {
    const hub = world(database);
    await garage(hub);
    await fuel(hub, "2026-11-20", 50_100);
    await fuel(hub, "2026-12-01", 50_600);
    expect(await hub.call("car.stats", { period: "all" })).toMatchObject({
      total: 4800,
      distanceKm: 600,
      consumption: { allTime: 8 },
      fuel: { fills: 2, liters: 80, pricePerLiter: 60 },
    });
    expect(await hub.call("car.overview", {})).toMatchObject({
      summary: { odometer: 50_600, consumption: 8, fuel: { tankLiters: 50, liters: 50 } },
    });
  });
});

describe("receipts of a chat", () => {
  test("a record that is refused keeps no file", async () => {
    const hub = world(database);
    await garage(hub);
    hub.sent.push(chatFile("receipt.jpg"));
    await expect(hub.call("car.add_fuel", { liters: 40, cost: 2400 })).rejects.toMatchObject({
      code: "CAR_MISSING_VALUE",
    });
    expect(hub.kept.size).toBe(0);
  });

  test("the photo of the message is kept and hung on the record", async () => {
    const hub = world(database);
    await garage(hub);
    hub.sent.push(chatFile("receipt.jpg"));
    await hub.call("car.add_expense", { category: "wash", cost: 600 });
    expect(hub.drafts.at(-1)?.payload).toMatchObject({ receiptId: hub.sent[0]?.id });
    const { id } = await hub.save();
    expect(await hub.services.files.ofEntry(hub.owner.userId, id)).toMatchObject([
      { origin: "chat", name: "receipt.jpg", artifactId: hub.sent[0]?.id },
    ]);
    await hub.call("car.remove_record", { id });
    expect(hub.released).toEqual([hub.sent[0]?.id ?? ""]);
  });

  test("a file joins a saved record and leaves it on undo", async () => {
    const hub = world(database);
    await garage(hub);
    await hub.call("car.add_expense", { category: "parking", cost: 200 });
    const { id } = await hub.save();
    const file = chatFile("ticket.pdf", "application/pdf");
    hub.sent.push(file);
    const input = { id, attachmentId: file.id };
    await hub.call("car.attach_receipt", input);
    expect(await hub.services.files.ofEntry(hub.owner.userId, id)).toHaveLength(1);
    await hub.undo("car.attach_receipt", input);
    expect(await hub.services.files.ofEntry(hub.owner.userId, id)).toEqual([]);
  });
});

describe("changes", () => {
  test("a record changes and comes back with its lines", async () => {
    const hub = world(database);
    await garage(hub);
    await hub.call("car.add_repair", {
      title: "Масло и фильтр",
      odometer: 50_200,
      items: [{ kind: "part", name: "Масло", quantity: 4, unitPrice: 900 }],
    });
    const { id } = await hub.save();
    const change = { id, cost: 5000, title: null, items: [] };
    await hub.call("car.change_record", change);
    expect(await hub.services.entries.byId(hub.owner.userId, id)).toMatchObject({
      cost: 500_000,
      title: null,
      items: [],
    });
    await hub.undo("car.change_record", change);
    expect(await hub.services.entries.byId(hub.owner.userId, id)).toMatchObject({
      cost: 360_000,
      title: "Масло и фильтр",
      items: [{ name: "Масло", quantity: 4, unitPrice: 90_000 }],
    });
  });

  test("another owner sees nothing and changes nothing", async () => {
    const hub = world(database);
    const car = await garage(hub);
    const { id } = await fuel(hub, "2026-12-01", 50_400);
    const stranger = world(database);
    expect(await stranger.call("car.record", { id }).catch(thrownModuleError)).toMatchObject({
      code: "CAR_NOT_FOUND",
    });
    await expect(stranger.call("car.remove_record", { id })).rejects.toMatchObject({
      code: "CAR_NOT_FOUND",
    });
    expect(await stranger.request("GET", "/car", { id: car })).toMatchObject({ status: 404 });
    await expect(stranger.call("car.records", { car })).rejects.toMatchObject({
      code: "CAR_UNKNOWN_CAR",
    });
  });
});

describe("tyres", () => {
  test("a swap takes one set off, puts another on and counts the distance of both", async () => {
    const hub = world(database);
    const car = await garage(hub);
    await hub.call("car.add_tire_swap", { season: "winter", brand: "Acme", odometer: 50_000 });
    await hub.save();
    await hub.call("car.add_tire_swap", { season: "summer", odometer: 53_000, cost: 2000 });
    await hub.save();
    const answer = await hub.call("car.tires", {});
    expect(answer).toMatchObject({
      sets: [
        { season: "summer", status: "mounted" },
        { season: "winter", status: "stored", mileage: 3000 },
      ],
    });
    const journal = await hub.services.entries.journal(hub.owner.userId, car);
    expect(journal.map((entry) => entry.type)).toEqual(["tires", "tires"]);
  });

  test("retiring a mounted set closes its stay, undo opens it again", async () => {
    const hub = world(database);
    const car = await garage(hub);
    await hub.call("car.add_tire_swap", { season: "winter", odometer: 50_000 });
    await hub.save();
    const [set] = await hub.services.tires.sets(hub.owner.userId, car);
    const retire = { id: set?.id, retire: "worn" };
    await hub.call("car.save_tire_set", retire);
    expect((await hub.services.tires.mounts(hub.owner.userId, car))[0]?.removedOdometer).toBe(
      50_000,
    );
    await hub.undo("car.save_tire_set", retire);
    expect((await hub.services.tires.mounts(hub.owner.userId, car))[0]?.removedAt).toBeNull();
    expect((await hub.services.tires.sets(hub.owner.userId, car))[0]?.status).toBe("mounted");
  });
});

describe("reminders and the schedule", () => {
  test("a reminder counts from the present odometer and again once done", async () => {
    const hub = world(database);
    const car = await garage(hub);
    const { reminderId: id } = Reminded.parse(
      await hub.call("car.save_reminder", { title: "Масло", intervalKm: 10_000 }),
    );
    expect(await hub.services.reminders.byId(hub.owner.userId, id)).toMatchObject({
      carId: car,
      lastDoneOdometer: 50_000,
    });
    await fuel(hub, "2026-12-01", 59_800);
    expect(await hub.call("car.reminders", {})).toMatchObject({
      reminders: [{ kmLeft: 200, state: "soon" }],
    });
    await hub.call("car.complete_reminder", { id });
    expect(await hub.call("car.reminders", {})).toMatchObject({
      reminders: [{ kmLeft: 10_000, state: "ok" }],
    });
  });

  test("a new schedule replaces the old one", async () => {
    const hub = world(database);
    const car = await garage(hub);
    await hub.call("car.save_schedule", { items: [{ title: "Масло", intervalKm: 10_000 }] });
    await hub.save();
    await hub.call("car.save_schedule", { items: [{ title: "Свечи", intervalKm: 30_000 }] });
    expect((await hub.save()).note).toContain("1");
    expect(await hub.services.schedule.list(hub.owner.userId, car)).toMatchObject([
      { title: "Свечи" },
    ]);
  });
});

describe("forms of the screens", () => {
  test("a record is saved at once, a file uploaded to it needs the permission", async () => {
    const hub = world(database);
    await garage(hub);
    const saved = await hub.request("POST", "/record", { type: "mileage", odometer: 50_050 });
    expect(saved.status).toBe(200);
    const id = idOf(saved.body);
    const data = Buffer.from([0xff, 0xd8, 0xff, 0x00]).toString("base64");
    const upload = { id, name: "a.jpg", mime: "image/jpeg", data };
    hub.outside.filesAllowed = false;
    expect(await hub.request("POST", "/record/file", upload)).toMatchObject({
      status: 403,
      body: { code: "CAR_FILES_NOT_ALLOWED" },
    });
    hub.outside.filesAllowed = true;
    expect((await hub.request("POST", "/record/file", upload)).status).toBe(200);
    expect(await hub.request("GET", "/record", { id })).toMatchObject({
      body: { files: [{ name: "a.jpg" }] },
    });
    expect(
      await hub.request("POST", "/record/file", { ...upload, data: btoa("hello") }),
    ).toMatchObject({ body: { code: "CAR_FILE_MISSING" } });
    expect(hub.published).toContain("car.changed");
  });
});

describe("the form of a car", () => {
  test("empties a field and leaves the rest, restoring an owned car changes nothing", async () => {
    const hub = world(database);
    const car = await garage(hub);
    expect((await hub.request("POST", "/car", { car, plate: null })).status).toBe(200);
    expect(await hub.services.cars.byId(hub.owner.userId, car)).toMatchObject({
      plate: null,
      tankLiters: 50,
    });
    await hub.call("car.restore", { car });
    expect((await hub.services.cars.byId(hub.owner.userId, car))?.isCurrent).toBe(true);
  });
});

describe("the smaller writes of the agent", () => {
  test("a wheel, a chosen car and a reminder are taken back; sets and reminders are removed", async () => {
    const hub = world(database);
    const first = await garage(hub);
    const second = await garage(hub, "Acme Wagon");
    const current = async () =>
      (await hub.services.cars.list(hub.owner.userId)).find((car) => car.isCurrent)?.id;
    await hub.call("car.select", { car: "Acme Wagon" });
    expect(await current()).toBe(second);
    await hub.undo("car.select", { car: "Acme Wagon" });
    expect(await current()).toBe(first);

    await hub.call("car.add_tire_swap", { car: first, season: "winter", odometer: 50_000 });
    await hub.save();
    const [set] = await hub.services.tires.sets(hub.owner.userId, first);
    const wheel = { setId: set?.id, position: "front_left", dotWeek: 23, dotYear: 2025 };
    await hub.call("car.save_wheel", wheel);
    expect(await hub.call("car.tires", { car: first })).toMatchObject({
      sets: [{ wheels: [{ position: "front_left", dotYear: 2025 }] }],
    });
    await hub.undo("car.save_wheel", wheel);
    expect(await hub.call("car.tires", { car: first })).toMatchObject({ sets: [{ wheels: [] }] });

    const { reminderId } = Reminded.parse(
      await hub.call("car.save_reminder", { car: first, title: "Свечи", intervalMonths: 12 }),
    );
    const change = { id: reminderId, intervalMonths: 24 };
    await hub.call("car.save_reminder", change);
    await hub.undo("car.save_reminder", change);
    expect(await hub.services.reminders.byId(hub.owner.userId, reminderId)).toMatchObject({
      intervalMonths: 12,
    });

    await hub.call("car.remove_reminder", { id: reminderId });
    await hub.call("car.remove_tire_set", { id: set?.id });
    expect(await hub.services.reminders.list(hub.owner.userId, first)).toEqual([]);
    expect(await hub.services.tires.sets(hub.owner.userId, first)).toEqual([]);
  });
});
