import { type OwnerContext, zonedToUtc } from "@mosaic/sdk";
import { z } from "zod";
import type { Announce } from "./changes.ts";
import type { EntriesStore, Entry } from "./entries-store.ts";
import { BadTime, EntryNotFound, NoTimer, TimerAlreadyRunning } from "./errors.ts";
import type { Memory } from "./memory.ts";
import type { ProjectsStore } from "./projects-store.ts";
import { toMinute } from "./time.ts";

export interface StartInput {
  project?: string | undefined;
  note?: string | undefined;
  tags?: string[] | undefined;
}

export interface StopInput {
  /** wall-clock time of the end; now when left out */
  at?: string | undefined;
  /** stops only if this very entry still runs, for a button that may be old */
  entryId?: string | undefined;
}

const Started = z.object({ id: z.string(), previousId: z.string().nullable() });
const Stopped = z.object({ id: z.string() });

export interface TimerParts {
  entries: EntriesStore;
  projects: ProjectsStore;
  memory: Memory;
  announce: Announce;
  now?: () => Date;
}

/** The one running entry: starting another closes it, so switching projects is one step */
export function createTimer({
  entries,
  projects,
  memory,
  announce,
  now = () => new Date(),
}: TimerParts) {
  const saved = async (userId: string, id: string): Promise<Entry> => {
    const entry = await entries.get(userId, id);
    if (!entry) throw new EntryNotFound();
    return entry;
  };

  const reopen = async (userId: string, id: string): Promise<boolean> => {
    if (await entries.running(userId)) return false;
    await entries.update(userId, id, { endedAt: null });
    return true;
  };

  const start = async (who: OwnerContext, input: StartInput): Promise<Entry> => {
    const { userId } = who;
    const projectId = input.project ? await projects.use(userId, input.project) : null;
    const note = input.note ?? "";
    const previous = await entries.running(userId);
    if (previous && previous.projectId === projectId && previous.note === note)
      throw new TimerAlreadyRunning();
    const at = toMinute(now());
    const id = await entries.startAfter(userId, previous?.id ?? null, {
      projectId,
      note,
      tags: input.tags ?? [],
      startedAt: at,
      endedAt: null,
      source: "timer",
      sourceRef: null,
    });
    if (id === null) throw new TimerAlreadyRunning();
    await memory.keep(userId, "start", input, { id, previousId: previous?.id ?? null });
    await announce(who);
    return saved(userId, id);
  };

  /** Takes a start back: the new entry goes, the one it closed runs on */
  const undoStart = async (who: OwnerContext, input: StartInput): Promise<boolean> => {
    const started = await memory.take(who.userId, "start", input, Started);
    if (!started || !(await entries.remove(who.userId, started.id))) return false;
    if (started.previousId !== null) await reopen(who.userId, started.previousId);
    await announce(who);
    return true;
  };

  const endOf = (entry: Entry, at: string | undefined, timeZone: string): Date => {
    const current = toMinute(now());
    if (at === undefined) return current;
    const end = zonedToUtc(at, timeZone);
    if (end < entry.startedAt) throw new BadTime("The end is before the timer started");
    if (end > current) throw new BadTime("The end cannot be later than now");
    return end;
  };

  const stop = async (who: OwnerContext, input: StopInput): Promise<Entry> => {
    const running = await entries.running(who.userId);
    if (!running || (input.entryId !== undefined && input.entryId !== running.id))
      throw new NoTimer();
    await entries.update(who.userId, running.id, {
      endedAt: endOf(running, input.at, who.timeZone),
    });
    await memory.keep(who.userId, "stop", input, { id: running.id });
    await announce(who);
    return saved(who.userId, running.id);
  };

  const undoStop = async (who: OwnerContext, input: StopInput): Promise<boolean> => {
    const stopped = await memory.take(who.userId, "stop", input, Stopped);
    if (!stopped || !(await reopen(who.userId, stopped.id))) return false;
    await announce(who);
    return true;
  };

  return { start, undoStart, stop, undoStop };
}

export type Timer = ReturnType<typeof createTimer>;
