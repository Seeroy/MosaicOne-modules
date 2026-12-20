import { expect, test } from "bun:test";
import { createRecords } from "../src/backend/records.ts";
import { createTimer } from "../src/backend/timer.ts";
import { fakeParts, WHO } from "./support/fake-stores.ts";

function world() {
  const clock = { now: new Date("2026-12-04T07:00:00Z") };
  const parts = fakeParts(clock);
  return {
    ...parts,
    timer: createTimer(parts),
    records: createRecords(parts),
    pass: (minutes: number) => {
      clock.now = new Date(clock.now.getTime() + minutes * 60_000);
    },
  };
}

test("a changed note is taken back without starting the stopped timer again", async () => {
  const w = world();
  const { id } = await w.timer.start(WHO, { note: "Acme" });
  const input = { id, note: "Acme report" };
  await w.records.update(WHO, input);
  w.pass(30);
  const stopped = await w.timer.stop(WHO, {});
  expect(await w.records.undoUpdate(WHO, input)).toBe(true);
  expect(await w.entries.get(WHO.userId, id)).toMatchObject({
    note: "Acme",
    endedAt: stopped.endedAt,
  });
});

test("an end given to the running entry is taken back", async () => {
  const w = world();
  const { id } = await w.timer.start(WHO, {});
  w.pass(60);
  const input = { id, end: "2026-12-04T10:30" };
  await w.records.update(WHO, input);
  expect(await w.records.undoUpdate(WHO, input)).toBe(true);
  expect((await w.entries.running(WHO.userId))?.id).toBe(id);
});

test("undo of an older start leaves the newer timer alone", async () => {
  const w = world();
  const first = await w.timer.start(WHO, { note: "first" });
  w.pass(10);
  const second = await w.timer.start(WHO, { note: "second" });
  expect(await w.timer.undoStart(WHO, { note: "first" })).toBe(true);
  expect(await w.entries.get(WHO.userId, first.id)).toBeNull();
  expect((await w.entries.running(WHO.userId))?.id).toBe(second.id);
});

test("undo of a switch runs the closed entry on", async () => {
  const w = world();
  const first = await w.timer.start(WHO, { note: "first" });
  w.pass(10);
  await w.timer.start(WHO, { note: "second" });
  expect(await w.timer.undoStart(WHO, { note: "second" })).toBe(true);
  expect((await w.entries.running(WHO.userId))?.id).toBe(first.id);
  expect(await w.timer.undoStart(WHO, { note: "second" })).toBe(false);
});
