import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { type Database, startDatabase } from "./support/database.ts";
import { idOf, pass, TODAY, type World, world } from "./support/setup.ts";

let database: Database;
beforeAll(async () => {
  database = await startDatabase();
}, 120_000);
afterAll(() => database.stop());

const SQUAT = { exercises: [{ name: "Приседания", sets: [{ count: 5, reps: 5, weight: 80 }] }] };

const journal = (gym: World) => gym.services.workouts.list(gym.owner.userId);

describe("a visit", () => {
  test("takes one visit off the pack, and undo gives it back", async () => {
    const gym = world(database);
    await pass(gym);
    const marked = await gym.call("sport.check_in", {});
    expect(marked).toMatchObject({ date: TODAY, charged: "Acme Fit", membership: { left: 11 } });
    await gym.undo("sport.check_in", {});
    expect(await gym.call("sport.gym_status", {})).toMatchObject({
      visitedToday: false,
      memberships: [{ left: 12 }],
    });
  });

  test("with a workout is a draft that writes nothing, then writes both", async () => {
    const gym = world(database);
    await pass(gym);
    await gym.preview("sport.log_visit", { workout: SQUAT });
    expect(await journal(gym)).toEqual([]);
    const marked = await gym.call("sport.log_visit", { workout: SQUAT });
    expect(marked).toMatchObject({ membership: { left: 11 }, workout: { title: "Приседания" } });
    expect(await journal(gym)).toHaveLength(1);
  });

  test("an unlimited membership only counts", async () => {
    const gym = world(database);
    await pass(gym, { visits: undefined, kind: "unlimited" });
    const marked = await gym.call("sport.check_in", {});
    expect(marked).toMatchObject({ membership: { left: null, used: 1 } });
  });

  test("is marked up to two days back and no further", async () => {
    const gym = world(database);
    await gym.call("sport.check_in", { date: "2026-12-01" });
    await expect(gym.call("sport.check_in", { date: "2026-11-30" })).rejects.toThrow(
      "SPORT_VISIT_DATE",
    );
    await expect(gym.call("sport.check_in", { date: "2026-12-04" })).rejects.toThrow(
      "SPORT_VISIT_DATE",
    );
  });

  test("is not charged twice by accident, a second one is asked for", async () => {
    const gym = world(database);
    await pass(gym);
    await gym.call("sport.check_in", {});
    await expect(gym.call("sport.check_in", { time: "19:00" })).rejects.toThrow(
      "SPORT_ALREADY_VISITED",
    );
    const second = await gym.call("sport.check_in", { second: true });
    expect(second).toMatchObject({ membership: { left: 10 } });
  });

  test("a workout told later joins it with no second charge", async () => {
    const gym = world(database);
    await pass(gym);
    await gym.call("sport.check_in", {});
    const joined = await gym.call("sport.log_visit", { workout: SQUAT });
    expect(joined).toMatchObject({ membership: { left: 11 }, workout: { title: "Приседания" } });
  });

  test("links a workout of the journal once", async () => {
    const gym = world(database);
    const done = { id: idOf(await gym.call("sport.save_workout", { title: "Ноги" })) };
    const saved = await gym.call("sport.save_visit", { workoutId: done.id });
    expect(saved).toMatchObject({ workout: { id: done.id, title: "Ноги" } });
    await expect(
      gym.call("sport.save_visit", { workoutId: done.id, second: true }),
    ).rejects.toThrow("SPORT_WORKOUT_TAKEN");
  });

  test("removed returns to the pack and takes the workout it wrote", async () => {
    const gym = world(database);
    await pass(gym);
    const marked = idOf(await gym.call("sport.log_visit", { workout: SQUAT }));
    await gym.call("sport.remove_visit", { id: marked });
    expect(await journal(gym)).toEqual([]);
    expect(await gym.call("sport.gym_status", {})).toMatchObject({ memberships: [{ left: 12 }] });
  });

  test("and its workout are refused as one when the tap is doubled", async () => {
    const gym = world(database);
    await pass(gym);
    const tap = () => gym.call("sport.log_visit", { workout: SQUAT });
    const taps = await Promise.allSettled([tap(), tap()]);
    expect(taps.map((item) => item.status).toSorted()).toEqual(["fulfilled", "rejected"]);
    expect(await journal(gym)).toHaveLength(1);
    expect(await gym.call("sport.gym_status", {})).toMatchObject({ memberships: [{ left: 11 }] });
  });

  test("keeps the workout of the journal it was linked to, and outlives a deleted one", async () => {
    const gym = world(database);
    const done = idOf(await gym.call("sport.save_workout", { title: "Ноги" }));
    const visit = idOf(await gym.call("sport.save_visit", { workoutId: done }));
    await gym.call("sport.remove_visit", { id: visit });
    expect(await journal(gym)).toHaveLength(1);
    await gym.call("sport.save_visit", { workoutId: done });
    await gym.call("sport.remove_workout", { id: done });
    expect(await gym.call("sport.visits", {})).toMatchObject({ visits: [{ workout: null }] });
  });

  test("changed with a told workout, undo takes the workout back", async () => {
    const gym = world(database);
    const id = idOf(await gym.call("sport.check_in", {}));
    const change = { id, workout: SQUAT };
    await gym.call("sport.save_visit", change);
    expect(await journal(gym)).toHaveLength(1);
    await gym.undo("sport.save_visit", change);
    expect(await journal(gym)).toEqual([]);
    expect(await gym.call("sport.visits", {})).toMatchObject({ total: 1 });
  });

  test("moved to another day takes the workout it wrote along, and undo brings both back", async () => {
    const gym = world(database);
    const id = idOf(await gym.call("sport.log_visit", { workout: SQUAT }));
    const move = { id, date: "2026-12-02" };
    await gym.call("sport.save_visit", move);
    expect((await journal(gym))[0]?.date).toBe("2026-12-02");
    await gym.undo("sport.save_visit", move);
    expect((await journal(gym))[0]?.date).toBe(TODAY);
  });

  test("a change is taken back after its membership was deleted", async () => {
    const gym = world(database);
    const paid = await pass(gym);
    const change = { id: idOf(await gym.call("sport.check_in", {})), note: "Acme" };
    await gym.call("sport.save_visit", change);
    await gym.call("sport.remove_membership", { id: paid });
    await gym.undo("sport.save_visit", change);
    expect(await gym.call("sport.visits", {})).toMatchObject({ visits: [{ charged: null }] });
  });

  test("another owner does not see it", async () => {
    const gym = world(database);
    const marked = idOf(await gym.call("sport.check_in", {}));
    const other = world(database);
    await expect(other.call("sport.remove_visit", { id: marked })).rejects.toThrow(
      "SPORT_NOT_FOUND",
    );
  });
});

describe("a membership", () => {
  test("is frozen and thawed, and undo brings the freeze back", async () => {
    const gym = world(database);
    const id = await pass(gym);
    const frozen = await gym.call("sport.freeze_membership", {
      id,
      from: TODAY,
      until: "2026-12-09",
    });
    expect(frozen).toMatchObject({ endsOn: "2027-03-07" });
    await expect(gym.call("sport.freeze_membership", { id, from: "2026-12-05" })).rejects.toThrow(
      "SPORT_FREEZE_OVERLAP",
    );
    expect(await gym.call("sport.check_in", {})).toMatchObject({ charged: null });
    expect(await gym.call("sport.unfreeze_membership", {})).toMatchObject({ endsOn: "2027-02-28" });
    await gym.undo("sport.unfreeze_membership", {});
    expect(await gym.call("sport.gym_status", {})).toMatchObject({
      memberships: [{ endsOn: "2027-03-07" }],
    });
  });

  test("an unlimited one told a number of visits becomes a pack", async () => {
    const gym = world(database);
    const id = await pass(gym, { visits: undefined, kind: "unlimited" });
    const changed = await gym.call("sport.save_membership", { id, visits: 8 });
    expect(changed).toMatchObject({ kind: "visits", visits: 8 });
  });

  test("a change keeps what was not told, and cannot hold fewer than were used", async () => {
    const gym = world(database);
    const id = await pass(gym, { usedBefore: 4 });
    const changed = await gym.call("sport.save_membership", { id, visits: 8 });
    expect(changed).toMatchObject({ club: "Acme Fit", visits: 8, left: 4 });
    await expect(gym.call("sport.save_membership", { id, visits: 3 })).rejects.toThrow(
      "SPORT_BAD_TERM",
    );
  });
});
