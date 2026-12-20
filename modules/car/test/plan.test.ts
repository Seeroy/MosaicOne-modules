import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { z } from "zod";
import { syncHubReminders } from "../src/backend/actions/hub-reminders.ts";
import { statusView } from "../src/backend/status-view.ts";
import { wordsOf } from "../src/backend/words.ts";
import { doneBy } from "../src/domain/match.ts";
import { CarData } from "../src/shared/contract.ts";
import { InsuranceData } from "../src/shared/insurance-contract.ts";
import { OverviewData, PaceData, ReportFile, StatsData } from "../src/shared/screens-contract.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { idOf, type World, world } from "./support/setup.ts";

let database: Database;
beforeAll(async () => {
  database = await startDatabase();
}, 120_000);
afterAll(() => database.stop());

const garage = async (hub: World): Promise<string> => {
  await hub.call("car.save_car", {
    name: "Acme Roadster",
    tankLiters: 50,
    odometer: 50_000,
    powerHp: 120,
  });
  return (await hub.save()).id;
};

const sync = (hub: World) => syncHubReminders(hub.services, hub.owner);

const read = async (hub: World, path: string, query: Record<string, string>) => {
  const answer = await hub.request("GET", path, query);
  expect(answer.status).toBe(200);
  return answer.body;
};

describe("a job told in other words", () => {
  const done = (title: string, line: string, words: string[] = []) =>
    doneBy({ title, words }, [line]);

  test("is matched by the roots of its words", () => {
    expect(done("Замена масла", "масло моторное 5w40")).toBe(true);
    expect(done("Замена масла в двигателе", "Shell 5W-40, 4 л")).toBe(true);
    expect(done("Тормозные колодки", "замена передних тормозных колодок")).toBe(true);
    expect(done("Ремень ГРМ", "замена ремня ГРМ")).toBe(true);
    expect(done("Oil change", "engine oil 5w30")).toBe(true);
    expect(done("ТО коробки", "ATF WS 4 л", ["ATF"])).toBe(true);
  });

  test("is not taken for another job", () => {
    expect(done("Замена масла", "фильтр масляный")).toBe(false);
    expect(done("Салонный фильтр", "фильтр воздушный")).toBe(false);
    expect(done("Замена", "замена")).toBe(false);
  });

  test("may stand on two lines", () => {
    const lines = ["масло 5w30", "фильтр масляный"];
    expect(doneBy({ title: "Масло и масляный фильтр", words: [] }, lines)).toBe(true);
  });
});

describe("maintenance", () => {
  test("a repair marks the reminder its works are about, and the draft says so", async () => {
    const hub = world(database);
    const car = await garage(hub);
    await hub.request("POST", "/schedule", {
      car,
      items: [{ title: "Замена масла", intervalKm: 10_000, intervalMonths: 12 }],
    });
    expect((await hub.request("POST", "/schedule/reminders", { car })).status).toBe(200);
    const offer = await hub.call("car.add_repair", {
      odometer: 52_000,
      cost: 4800,
      items: [{ kind: "part", name: "Масло моторное 5w40" }],
    });
    expect(offer).toMatchObject({ completesReminders: ["Замена масла"] });
    expect((await hub.save()).note).toContain("Замена масла");
    const screen = CarData.parse(await read(hub, "/car", { id: car }));
    expect(screen.reminders).toMatchObject([{ lastDoneOdometer: 52_000, kmLeft: 10_000 }]);
    expect(screen.schedule).toMatchObject([{ lastDoneOdometer: 52_000, reminded: true }]);
  });

  test("the hub holds one reminder per job and lets it go with the job", async () => {
    const hub = world(database);
    await garage(hub);
    const made = await hub.call("car.save_reminder", { title: "Свечи", intervalMonths: 12 });
    await Promise.all([sync(hub), sync(hub)]);
    await sync(hub);
    expect(hub.reminders).toMatchObject([
      { text: "Acme Roadster: пора - Свечи", at: "2027-12-03T10:00", ref: { entity: "service" } },
    ]);
    const { reminderId } = z.object({ reminderId: z.string() }).parse(made);
    await hub.call("car.remove_reminder", { id: reminderId });
    await sync(hub);
    expect(hub.reminders).toEqual([]);
  });

  test("what is overdue is told once", async () => {
    const hub = world(database);
    await garage(hub);
    await hub.call("car.save_reminder", { title: "Антифриз", intervalKm: 1000 });
    await hub.call("car.add_mileage", { odometer: 52_000 });
    await hub.save();
    await sync(hub);
    expect(hub.reminders).toHaveLength(1);
    hub.reminders.splice(0);
    await sync(hub);
    expect(hub.reminders).toEqual([]);
  });
});

const stateOf = async (hub: World, car: string) =>
  CarData.parse(await read(hub, "/car", { id: car })).reminders[0];

const drive = async (hub: World, car: string) => {
  for (const [date, odometer] of [
    ["2026-06-01", 51_000],
    ["2026-12-01", 60_000],
  ] as const) {
    await hub.request("POST", "/record", { type: "mileage", car, date, odometer });
  }
};

describe("what maintenance is counted from", () => {
  test("work of a past day counts from the odometer of that day", async () => {
    const hub = world(database);
    const car = await garage(hub);
    await drive(hub, car);
    const made = await hub.call("car.save_reminder", {
      title: "Замена масла",
      intervalKm: 10_000,
      lastDoneOn: "2026-05-01",
    });
    const id = z.object({ reminderId: z.string() }).parse(made).reminderId;
    expect((await stateOf(hub, car))?.lastDoneOdometer).toBe(50_000);
    await hub.call("car.complete_reminder", { id, date: "2026-06-10" });
    expect(await stateOf(hub, car)).toMatchObject({ lastDoneOdometer: 51_000, kmLeft: 1000 });
    await hub.request("POST", "/record", {
      type: "repair",
      car,
      title: "Замена масла",
      cost: 5000,
      date: "2026-07-01",
    });
    expect((await stateOf(hub, car))?.lastDoneOdometer).toBe(51_000);
  });

  test("the schedule counts from the odometer of the day its work was done", async () => {
    const hub = world(database);
    const car = await garage(hub);
    await drive(hub, car);
    await hub.request("POST", "/record", {
      type: "repair",
      car,
      title: "Замена масла",
      cost: 5000,
      date: "2026-07-01",
    });
    const items = [{ title: "Замена масла", intervalKm: 10_000 }];
    await hub.request("POST", "/schedule", { car, items });
    await hub.call("car.remind_from_schedule", {});
    expect((await stateOf(hub, car))?.lastDoneOdometer).toBe(51_000);
  });

  test("a reminder made before any reading counts from the first one", async () => {
    const hub = world(database);
    await hub.call("car.save_car", { name: "Acme Wagon" });
    const { id: car } = await hub.save();
    await hub.call("car.save_reminder", { title: "Антифриз", intervalKm: 1000 });
    hub.clock.now = new Date("2026-12-10T06:00:00Z");
    for (const odometer of [30_000, 31_500]) {
      await hub.request("POST", "/record", { type: "mileage", car, odometer });
      hub.clock.now = new Date("2026-12-20T06:00:00Z");
    }
    expect(await stateOf(hub, car)).toMatchObject({ kmLeft: -500, state: "overdue" });
  });

  test("a notice of the due day marked as done is not repeated the next day", async () => {
    const hub = world(database);
    await garage(hub);
    await hub.call("car.save_reminder", { title: "Свечи", intervalMonths: 1 });
    await sync(hub);
    expect(hub.reminders).toMatchObject([{ at: "2027-01-03T10:00" }]);
    for (const item of hub.reminders) Object.assign(item, { past: true, done: true });
    hub.clock.now = new Date("2027-01-04T06:00:00Z");
    await sync(hub);
    expect(hub.reminders).toHaveLength(1);
  });

  test("the distance of a month cut by the window goes with all its days", async () => {
    const hub = world(database);
    const car = await garage(hub);
    for (const [date, odometer] of [
      ["2026-10-31", 50_100],
      ["2026-11-01", 50_700],
      ["2026-12-01", 50_800],
    ] as const) {
      await hub.request("POST", "/record", { type: "mileage", car, date, odometer });
    }
    const { months } = PaceData.parse(await read(hub, "/pace", { car, window: "month" }));
    expect(months).toContainEqual({ key: "2026-11", kmPerDay: 20 });
  });
});

describe("insurance", () => {
  const policy = {
    kind: "osago",
    insurer: "Acme Insurance",
    startsOn: "2026-06-01",
    premium: 9000,
    territory: "Казань",
    drivers: [{ name: "Alex", birthDate: "1990-05-01", licenseSince: "2012-01-01", kbm: 0.91 }],
  };

  test("a policy is a draft, its premium a spending, its end a reminder", async () => {
    const hub = world(database);
    const car = await garage(hub);
    await hub.call("car.add_policy", policy);
    expect(await hub.services.policies.list(hub.owner.userId, car)).toEqual([]);
    const { id } = await hub.save();
    expect(await hub.services.entries.journal(hub.owner.userId, car)).toMatchObject([
      { type: "expense", category: "insurance", cost: 900_000, source: "insurance" },
    ]);
    const screen = InsuranceData.parse(await read(hub, "/insurance", { car }));
    expect(screen.osago).toMatchObject({ endsOn: "2027-05-31", drivers: ["Alex"] });
    expect(screen.estimate?.expected).toBeGreaterThan(0);
    await sync(hub);
    expect(hub.reminders.map((item) => item.at)).toEqual([
      "2027-05-01T10:00",
      "2027-05-24T10:00",
      "2027-05-30T10:00",
    ]);
    expect(InsuranceData.parse(await read(hub, "/policy", { id })).osago?.id).toBe(id);

    await hub.call("car.remove_policy", { id });
    expect(await hub.services.entries.journal(hub.owner.userId, car)).toEqual([]);
    await sync(hub);
    expect(hub.reminders).toEqual([]);
  });

  test("a new start moves only an end that was counted from it", async () => {
    const hub = world(database);
    const car = await garage(hub);
    const save = async (body: object) => idOf((await hub.request("POST", "/policy", body)).body);
    const end = async (id: string) =>
      (await hub.services.policies.byId(hub.owner.userId, id))?.endsOn;
    const whole = await save({ ...policy, car });
    await save({ id: whole, kind: "osago", startsOn: "2026-06-11" });
    expect(await end(whole)).toBe("2027-06-10");
    const short = await save({ ...policy, car, endsOn: "2026-11-30" });
    await save({ id: short, kind: "osago", startsOn: "2026-06-02" });
    expect(await end(short)).toBe("2026-11-30");
  });

  test("a payout the driver caused lowers the class from the next April, undo takes it back", async () => {
    const hub = world(database);
    const car = await garage(hub);
    await hub.request("POST", "/policy", { ...policy, car });
    const before = InsuranceData.parse(await read(hub, "/insurance", { car })).drivers[0];
    const payout = { driver: "alex", date: "2026-11-01", amount: 30_000 };
    await hub.call("car.add_payout", payout);
    const after = InsuranceData.parse(await read(hub, "/insurance", { car })).drivers[0];
    expect(after?.claims).toBe(1);
    expect(after?.next.value).toBeGreaterThan(before?.next.value ?? 9);
    await hub.undo("car.add_payout", payout);
    expect(InsuranceData.parse(await read(hub, "/insurance", { car })).payouts).toEqual([]);
  });
});

describe("the screens of a car and its files", () => {
  const filled = async (hub: World) => {
    const car = await garage(hub);
    for (const [date, odometer] of [
      ["2026-10-01", 50_400],
      ["2026-11-01", 50_900],
      ["2026-12-01", 51_400],
    ] as const) {
      await hub.request("POST", "/record", {
        type: "fuel",
        date,
        odometer,
        liters: 40,
        cost: 2400,
        place: "Лукойл",
      });
    }
    return car;
  };

  test("overview, statistics and pace fit their contracts", async () => {
    const hub = world(database);
    const car = await filled(hub);
    const overview = OverviewData.parse(await read(hub, "/overview", { id: car }));
    expect(overview.trend).toHaveLength(6);
    expect(overview.consumption).toEqual([8, 8]);
    const stats = StatsData.parse(await read(hub, "/stats", { car, period: "all" }));
    expect(stats).toMatchObject({ total: 7200, spend: { fuel: 7200 }, distanceKm: 1400 });
    expect(stats.stations).toMatchObject([{ name: "Лукойл", fills: 3 }]);
    const picked = await read(hub, "/stats", { car, from: "2026-11-01", to: "2026-11-30" });
    expect(StatsData.parse(picked).total).toBe(2400);
    expect(
      PaceData.parse(await read(hub, "/pace", { car, window: "all" })).kmPerDay,
    ).toBeGreaterThan(0);
  });

  test("the widget draws the current car", async () => {
    const hub = world(database);
    await filled(hub);
    const view = statusView(hub.services);
    const data = await view.load({ params: view.params.parse({}), ctx: hub.owner });
    const node = JSON.stringify(view.render(data, wordsOf("ru")));
    expect(node).toContain("Acme Roadster");
    expect(node).toContain("/m/car/add/fuel");
  });

  test("the report and the table are files of the module the chat can show", async () => {
    const hub = world(database);
    const car = await filled(hub);
    const answer = await hub.call("car.report", {});
    expect(answer).toMatchObject({ records: 3, artifact: { kind: "pdf" } });
    const [pdf] = hub.stored;
    expect(
      Buffer.from(pdf?.content ?? "")
        .subarray(0, 4)
        .toString(),
    ).toBe("%PDF");
    await hub.call("car.export_csv", { from: "2026-11-01" });
    expect(Buffer.from(hub.stored[1]?.content ?? "").toString()).toContain("date;type;odometer");
    const file = await hub.request("POST", "/report", { car, kind: "csv" });
    expect(ReportFile.parse(file.body).name).toBe("Acme-Roadster.csv");
    hub.outside.filesAllowed = false;
    await expect(hub.call("car.report", {})).rejects.toMatchObject({
      code: "CAR_FILES_NOT_ALLOWED",
    });
  });

  test("a reminder is made and a wheel is dated from the screens", async () => {
    const hub = world(database);
    const car = await garage(hub);
    const made = await hub.request("POST", "/reminder", {
      car,
      title: "Тормоза",
      intervalKm: 5000,
    });
    const reminder = await read(hub, "/reminder", { id: idOf(made.body) });
    expect(reminder).toMatchObject({ reminder: { title: "Тормоза", kmLeft: 5000 } });
    const set = await hub.request("POST", "/tireset", { car, season: "summer" });
    const setId = idOf(set.body);
    const wheel = { setId, position: "front_left", dotWeek: 12, dotYear: 2024 };
    expect((await hub.request("POST", "/wheel", wheel)).status).toBe(200);
    await hub.request("POST", "/wheel", { setId, position: "front_left", dotWeek: null });
    expect(await hub.services.tires.wheels(hub.owner.userId, [setId])).toMatchObject([
      { dotWeek: null, dotYear: 2024 },
    ]);
  });
});
