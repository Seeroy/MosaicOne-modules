import { type JsonValue, type OwnerContext, zonedToUtc } from "@mosaic/sdk";
import { z } from "zod";
import type { Announce } from "./changes.ts";
import type { EntriesStore, Entry, EntryPatch } from "./entries-store.ts";
import { BadTime, EntryNotFound } from "./errors.ts";
import type { Memory } from "./memory.ts";
import type { ProjectsStore } from "./projects-store.ts";
import { minutesBetween, toMinute } from "./time.ts";
import { words } from "./words.ts";

export interface AddInput {
  start: string;
  end: string;
  project?: string | undefined;
  note?: string | undefined;
  tags?: string[] | undefined;
}

export interface UpdateInput {
  id: string;
  start?: string | undefined;
  end?: string | undefined;
  /** null takes the project off */
  project?: string | null | undefined;
  note?: string | undefined;
  tags?: string[] | undefined;
}

export interface FocusInput {
  sessionId: string;
  /** ISO 8601 UTC, as the notification about the session carries it */
  endedAt: string;
  minutes: number;
}

/** only what a change touched, so taking it back leaves the rest alone */
const Before = z.object({
  projectId: z.string().nullable().exactOptional(),
  note: z.string().exactOptional(),
  tags: z.array(z.string()).exactOptional(),
  startedAt: z.coerce.date().exactOptional(),
  endedAt: z.coerce.date().nullable().exactOptional(),
});

const beforeOf = (entry: Entry, patch: EntryPatch): JsonValue => ({
  ...(patch.projectId !== undefined && { projectId: entry.projectId }),
  ...(patch.note !== undefined && { note: entry.note }),
  ...(patch.tags !== undefined && { tags: entry.tags }),
  ...(patch.startedAt !== undefined && { startedAt: entry.startedAt.toISOString() }),
  ...(patch.endedAt !== undefined && { endedAt: entry.endedAt?.toISOString() ?? null }),
});

const MAX_MINUTES = 24 * 60;

export const focusRef = (sessionId: string): string => `focus:${sessionId}`;

const spanOf = (input: { start: string; end: string }, timeZone: string): [Date, Date] => [
  zonedToUtc(input.start, timeZone),
  zonedToUtc(input.end, timeZone),
];

const timesOf = (input: UpdateInput, timeZone: string): EntryPatch => ({
  ...(input.start !== undefined && { startedAt: zonedToUtc(input.start, timeZone) }),
  ...(input.end !== undefined && { endedAt: zonedToUtc(input.end, timeZone) }),
});

export interface RecordsParts {
  entries: EntriesStore;
  projects: ProjectsStore;
  memory: Memory;
  announce: Announce;
  now?: () => Date;
}

/** Entries written by hand, changed after the fact, or counted from a focus session */
export function createRecords({
  entries,
  projects,
  memory,
  announce,
  now = () => new Date(),
}: RecordsParts) {
  const must = async (userId: string, id: string): Promise<Entry> => {
    const entry = await entries.get(userId, id);
    if (!entry) throw new EntryNotFound();
    return entry;
  };

  const check = (startedAt: Date, endedAt: Date | null): void => {
    const current = toMinute(now());
    if (startedAt > current || (endedAt && endedAt > current))
      throw new BadTime("Work cannot be written down ahead of time");
    if (!endedAt) return;
    const minutes = minutesBetween(startedAt, endedAt);
    if (endedAt <= startedAt) throw new BadTime("The end has to be after the start");
    if (minutes > MAX_MINUTES) throw new BadTime("One entry is at most 24 hours long");
  };

  const add = async (who: OwnerContext, input: AddInput): Promise<Entry> => {
    const [startedAt, endedAt] = spanOf(input, who.timeZone);
    check(startedAt, endedAt);
    const id = await entries.insert(who.userId, {
      projectId: input.project ? await projects.use(who.userId, input.project) : null,
      note: input.note ?? "",
      tags: input.tags ?? [],
      startedAt,
      endedAt,
      source: "manual",
      sourceRef: null,
    });
    if (id === null) throw new Error("The entry was not written, try again");
    await announce(who);
    return must(who.userId, id);
  };

  const undoAdd = async (who: OwnerContext, input: AddInput): Promise<boolean> => {
    const found = await entries.manualAt(who.userId, ...spanOf(input, who.timeZone));
    if (!found) return false;
    await entries.remove(who.userId, found.id);
    await announce(who);
    return true;
  };

  const labelsOf = async (who: OwnerContext, input: UpdateInput): Promise<EntryPatch> => ({
    ...(input.project !== undefined && {
      projectId: input.project === null ? null : await projects.use(who.userId, input.project),
    }),
    ...(input.note !== undefined && { note: input.note }),
    ...(input.tags !== undefined && { tags: input.tags }),
  });

  const update = async (who: OwnerContext, input: UpdateInput): Promise<Entry> => {
    const before = await must(who.userId, input.id);
    const times = timesOf(input, who.timeZone);
    if (times.startedAt !== undefined || times.endedAt !== undefined)
      check(times.startedAt ?? before.startedAt, times.endedAt ?? before.endedAt);
    // the project is made only once the times are accepted
    const patch = { ...times, ...(await labelsOf(who, input)) };
    await entries.update(who.userId, input.id, patch);
    await memory.keep(who.userId, "update", input, beforeOf(before, patch));
    await announce(who);
    return must(who.userId, input.id);
  };

  const undoUpdate = async (who: OwnerContext, input: UpdateInput): Promise<boolean> => {
    const before = await memory.take(who.userId, "update", input, Before);
    if (!before) return false;
    // another timer may have started since the change ended this one
    const running = before.endedAt === null ? await entries.running(who.userId) : null;
    if (running && running.id !== input.id) return false;
    await entries.update(who.userId, input.id, before);
    await announce(who);
    return true;
  };

  const remove = async (who: OwnerContext, id: string): Promise<boolean> => {
    const removed = await entries.remove(who.userId, id);
    if (removed) await announce(who);
    return removed;
  };

  /** Counting the same session twice changes nothing */
  const countFocus = async (who: OwnerContext, input: FocusInput): Promise<Entry> => {
    const sourceRef = focusRef(input.sessionId);
    const endedAt = toMinute(new Date(input.endedAt));
    const startedAt = new Date(endedAt.getTime() - input.minutes * 60_000);
    check(startedAt, endedAt);
    const id = await entries.insert(who.userId, {
      projectId: null,
      note: words(who.locale).focusNote,
      tags: [],
      startedAt,
      endedAt,
      source: "focus",
      sourceRef,
    });
    if (id !== null) await announce(who);
    const entry = await entries.bySource(who.userId, sourceRef);
    if (!entry) throw new EntryNotFound();
    return entry;
  };

  const undoFocus = async (who: OwnerContext, sessionId: string): Promise<boolean> => {
    const entry = await entries.bySource(who.userId, focusRef(sessionId));
    return entry ? remove(who, entry.id) : false;
  };

  return { must, add, undoAdd, update, undoUpdate, remove, countFocus, undoFocus };
}

export type Records = ReturnType<typeof createRecords>;
