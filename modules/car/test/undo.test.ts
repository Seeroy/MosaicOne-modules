import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { z } from "zod";
import { type Database, startDatabase } from "./support/database.ts";
import { idOf, type World, world } from "./support/setup.ts";

let database: Database;
beforeAll(async () => {
  database = await startDatabase();
}, 120_000);
afterAll(() => database.stop());

const addCar = async (hub: World, name: string): Promise<string> => {
  await hub.call("car.save_car", { name, odometer: 50_000 });
  return (await hub.save()).id;
};

const current = async (hub: World) =>
  (await hub.services.cars.list(hub.owner.userId)).find((car) => car.isCurrent)?.name;

const addSet = async (hub: World, season: string): Promise<string> =>
  z.object({ setId: z.string() }).parse(await hub.call("car.save_tire_set", { season })).setId;

const putOn = async (hub: World, setId: string, odometer: number) => {
  await hub.call("car.add_tire_swap", { setId, odometer });
  return hub.save();
};

describe("undo after the owner went on", () => {
  test("a garage keeps a current car when the previous one is gone", async () => {
    const hub = world(database);
    const first = await addCar(hub, "Acme Roadster");
    await addCar(hub, "Acme Wagon");
    const select = { car: "Acme Wagon" };
    await hub.call("car.select", select);
    await hub.call("car.remove_car", { car: first });
    await hub.undo("car.select", select);
    expect(await current(hub)).toBe("Acme Wagon");
  });

  test("bringing a car back from the archive does not leave the garage without a current one", async () => {
    const hub = world(database);
    await addCar(hub, "Acme Roadster");
    const second = await addCar(hub, "Acme Wagon");
    const archive = { car: second };
    await hub.call("car.archive", archive);
    await hub.call("car.remove_car", { car: "Acme Roadster" });
    await hub.undo("car.archive", archive);
    expect(await current(hub)).toBe("Acme Wagon");
  });

  test("a change of a record that was deleted is not brought back", async () => {
    const hub = world(database);
    await addCar(hub, "Acme Roadster");
    await hub.call("car.add_repair", {
      title: "Oil",
      items: [{ kind: "part", name: "Oil 5W-40", unitPrice: 3000 }],
    });
    const { id } = await hub.save();
    const change = { id, cost: 3500 };
    await hub.call("car.change_record", change);
    await hub.call("car.remove_record", { id });
    expect(await hub.undo("car.change_record", change)).toEqual({ restored: true });
    expect(await hub.services.entries.byId(hub.owner.userId, id)).toBeNull();
  });

  test("a note of a wheel does not outlive its set", async () => {
    const hub = world(database);
    await addCar(hub, "Acme Roadster");
    const setId = await addSet(hub, "summer");
    await hub.call("car.save_wheel", { setId, position: "spare", note: "Worn" });
    const note = { setId, position: "spare", note: "Flat" };
    await hub.call("car.save_wheel", note);
    await hub.call("car.remove_tire_set", { id: setId });
    expect(await hub.undo("car.save_wheel", note)).toEqual({ restored: true });
  });

  test("a retired set comes back to storage when another one is on the car", async () => {
    const hub = world(database);
    const car = await addCar(hub, "Acme Roadster");
    const summer = await addSet(hub, "summer");
    const winter = await addSet(hub, "winter");
    await putOn(hub, summer, 50_100);
    const retire = { id: summer, retire: "worn" };
    await hub.call("car.save_tire_set", retire);
    await putOn(hub, winter, 50_200);
    await hub.undo("car.save_tire_set", retire);
    const { userId } = hub.owner;
    const sets = await hub.services.tires.sets(userId, car);
    expect(sets.map((set) => set.status)).toEqual(["stored", "mounted"]);
    const mounts = await hub.services.tires.mounts(userId, car);
    expect(mounts.filter((mount) => mount.removedAt === null)).toHaveLength(1);
  });

  test("a retired set goes back on the car, a renamed one keeps where it is", async () => {
    const hub = world(database);
    const car = await addCar(hub, "Acme Roadster");
    const summer = await addSet(hub, "summer");
    const rename = { id: summer, brand: "Acme Tyres" };
    await hub.call("car.save_tire_set", rename);
    await putOn(hub, summer, 50_100);
    await hub.undo("car.save_tire_set", rename);
    const set = () => hub.services.tires.set(hub.owner.userId, summer);
    expect(await set()).toMatchObject({ brand: null, status: "mounted" });
    const retire = { id: summer, retire: "worn" };
    await hub.call("car.save_tire_set", retire);
    await hub.undo("car.save_tire_set", retire);
    expect(await set()).toMatchObject({ status: "mounted", retiredAt: null });
    const mounts = await hub.services.tires.mounts(hub.owner.userId, car);
    expect(mounts).toMatchObject([{ removedAt: null }]);
  });
});

describe("what a form or the model may get wrong", () => {
  test("a day that is not in the calendar is refused by its code", async () => {
    const hub = world(database);
    const car = await addCar(hub, "Acme Roadster");
    const bad = { code: "CAR_BAD_DATE" };
    for (const from of ["2026-13-45", "2026-02-31"]) {
      for (const path of ["/records", "/stats", "/pace"]) {
        const answer = await hub.request("GET", path, { car, from });
        expect(answer).toEqual({ status: 422, body: bad });
      }
      await expect(hub.call("car.records", { from })).rejects.toMatchObject(bad);
      await expect(hub.call("car.archive", { car, soldOn: from })).rejects.toMatchObject(bad);
      const record = { type: "mileage", car, date: from, odometer: 50_100 };
      expect((await hub.request("POST", "/record", record)).status).toBe(422);
    }
  });

  test("a long name that is taken gets its number inside the limit", async () => {
    const hub = world(database);
    const name = "A".repeat(60);
    await addCar(hub, name);
    await addCar(hub, name);
    const names = (await hub.services.cars.list(hub.owner.userId)).map((car) => car.name);
    expect(names).toEqual([name, `${"A".repeat(58)} 2`]);
  });

  test("a price that gives an absurd volume is asked about", async () => {
    const hub = world(database);
    const car = await addCar(hub, "Acme Roadster");
    const record = { type: "fuel", car, odometer: 50_100 };
    for (const sums of [
      { cost: 100_000_000, pricePerLiter: 0.01 },
      { cost: 1, pricePerLiter: 10_000 },
    ]) {
      const answer = await hub.request("POST", "/record", { ...record, ...sums });
      expect(answer).toEqual({ status: 422, body: { code: "CAR_MISSING_VALUE" } });
    }
  });

  test("a sound is not taken for a picture", async () => {
    const hub = world(database);
    const car = await addCar(hub, "Acme Roadster");
    const send = (kind: string) =>
      hub.request("POST", "/car/photo", {
        car,
        name: "file",
        mime: "image/webp",
        data: Buffer.from(`RIFF1234${kind}`).toString("base64"),
      });
    expect((await send("WAVE")).body).toEqual({ code: "CAR_FILE_MISSING" });
    expect(idOf((await send("WEBP")).body)).toBe(car);
  });
});
