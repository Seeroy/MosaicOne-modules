import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { syncNotices } from "../src/backend/gym/actions/notices.ts";
import { type Database, startDatabase } from "./support/database.ts";
import { pass, world } from "./support/setup.ts";

let database: Database;
beforeAll(async () => {
  database = await startDatabase();
}, 120_000);
afterAll(() => database.stop());

describe("the reminders of a membership", () => {
  test("one comes a week before the end, and moves with it", async () => {
    const gym = world(database);
    const id = await pass(gym, { endsOn: "2026-12-31" });
    expect(gym.reminders.open.map((item) => item.at)).toEqual(["2026-12-24T10:00"]);
    await gym.call("sport.save_membership", { id, endsOn: "2027-01-31" });
    expect(gym.reminders.open.map((item) => item.at)).toEqual(["2027-01-24T10:00"]);
    await syncNotices(gym.services, gym.owner);
    expect(gym.reminders.open).toHaveLength(1);
  });

  test("few visits left are told, and taken back with the visit", async () => {
    const gym = world(database);
    await pass(gym, { visits: 3, endsOn: null });
    expect(gym.reminders.open).toEqual([]);
    await gym.call("sport.check_in", {});
    expect(gym.reminders.open.map((item) => item.title)).toEqual([
      expect.stringContaining("Acme Fit"),
    ]);
    await gym.undo("sport.check_in", {});
    expect(gym.reminders.open).toEqual([]);
  });

  test("go with the membership", async () => {
    const gym = world(database);
    const id = await pass(gym, { endsOn: "2026-12-31" });
    await gym.call("sport.remove_membership", { id });
    expect(gym.reminders.open).toEqual([]);
  });

  test("without the reminders module the hub tells when the day comes, once", async () => {
    const gym = world(database);
    gym.reminders.absent = true;
    await pass(gym, { endsOn: "2026-12-31" });
    expect(gym.notified).toEqual([]);
    gym.clock.now = new Date("2026-12-24T06:30:00Z");
    await syncNotices(gym.services, gym.owner);
    await syncNotices(gym.services, gym.owner);
    expect(gym.notified).toHaveLength(1);
  });
});
