import type { Kysely, Selectable } from "kysely";
import type { EntrySource, WorkDb } from "./work-db.ts";

export interface Entry {
  id: string;
  projectId: string | null;
  project: string | null;
  note: string;
  tags: string[];
  startedAt: Date;
  /** null while the timer runs */
  endedAt: Date | null;
  source: EntrySource;
  sourceRef: string | null;
}

export type NewEntry = Omit<Entry, "id" | "project">;
export type EntryPatch = Partial<Omit<NewEntry, "source" | "sourceRef">>;

type Row = Selectable<WorkDb["entry"]> & { project: string | null };

const toEntry = (row: Row): Entry => ({
  id: row.id,
  projectId: row.project_id,
  project: row.project,
  note: row.note,
  tags: row.tags,
  startedAt: row.started_at,
  endedAt: row.ended_at,
  source: row.source,
  sourceRef: row.source_ref,
});

// far above a year of entries of one person, only a guard against a runaway query
const MAX_ROWS = 20_000;

const columns = (patch: EntryPatch) => ({
  ...(patch.projectId !== undefined && { project_id: patch.projectId }),
  ...(patch.note !== undefined && { note: patch.note }),
  ...(patch.tags !== undefined && { tags: patch.tags }),
  ...(patch.startedAt !== undefined && { started_at: patch.startedAt }),
  ...(patch.endedAt !== undefined && { ended_at: patch.endedAt }),
});

async function insertInto(
  target: Kysely<WorkDb>,
  userId: string,
  entry: NewEntry,
): Promise<string | null> {
  const row = await target
    .insertInto("entry")
    .values({
      user_id: userId,
      project_id: entry.projectId,
      note: entry.note,
      tags: entry.tags,
      started_at: entry.startedAt,
      ended_at: entry.endedAt,
      source: entry.source,
      source_ref: entry.sourceRef,
    })
    .onConflict((conflict) => conflict.doNothing())
    .returning("id")
    .executeTakeFirst();
  return row?.id ?? null;
}

/** Every query takes the owner: another user's row does not exist for the module */
export function createEntriesStore(db: Kysely<WorkDb>) {
  const own = (userId: string) =>
    db
      .selectFrom("entry")
      .leftJoin("project", "project.id", "entry.project_id")
      .selectAll("entry")
      .select("project.name as project")
      .where("entry.user_id", "=", userId);

  const one = async (query: ReturnType<typeof own>): Promise<Entry | null> => {
    const row = await query.executeTakeFirst();
    return row ? toEntry(row) : null;
  };

  const get = (userId: string, id: string): Promise<Entry | null> =>
    one(own(userId).where("entry.id", "=", id));

  return {
    get,
    byIds: async (userId: string, ids: readonly string[]): Promise<Entry[]> =>
      ids.length === 0
        ? []
        : (await own(userId).where("entry.id", "in", ids).execute()).map(toEntry),
    running: (userId: string): Promise<Entry | null> =>
      one(own(userId).where("entry.ended_at", "is", null)),
    bySource: (userId: string, sourceRef: string): Promise<Entry | null> =>
      one(own(userId).where("entry.source_ref", "=", sourceRef)),
    /** entries that share time with `[from, to)`, the earliest first */
    overlapping: async (userId: string, from: Date, to: Date): Promise<Entry[]> =>
      (
        await own(userId)
          .where("entry.started_at", "<", to)
          .where((eb) => eb.or([eb("entry.ended_at", "is", null), eb("entry.ended_at", ">", from)]))
          .orderBy("entry.started_at")
          .limit(MAX_ROWS)
          .execute()
      ).map(toEntry),
    all: async (userId: string): Promise<Entry[]> =>
      (await own(userId).orderBy("entry.started_at").limit(MAX_ROWS).execute()).map(toEntry),
    /** the newest entry written by hand over exactly this time, for the undo of an add */
    manualAt: (userId: string, startedAt: Date, endedAt: Date): Promise<Entry | null> =>
      one(
        own(userId)
          .where("entry.source", "=", "manual")
          .where("entry.started_at", "=", startedAt)
          .where("entry.ended_at", "=", endedAt)
          .orderBy("entry.created_at", "desc"),
      ),
    /** null when another timer or the same focus session got there first */
    insert: (userId: string, entry: NewEntry): Promise<string | null> =>
      insertInto(db, userId, entry),
    /** closes the running entry and opens the next one, both or neither */
    startAfter: (
      userId: string,
      previousId: string | null,
      entry: NewEntry,
    ): Promise<string | null> =>
      db.transaction().execute(async (tx) => {
        if (previousId !== null)
          await tx
            .updateTable("entry")
            .set({ ended_at: entry.startedAt })
            .where("user_id", "=", userId)
            .where("id", "=", previousId)
            .where("ended_at", "is", null)
            .execute();
        return insertInto(tx, userId, entry);
      }),
    update: async (userId: string, id: string, patch: EntryPatch): Promise<void> => {
      const changed = columns(patch);
      if (Object.keys(changed).length === 0) return;
      await db
        .updateTable("entry")
        .set(changed)
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },
    remove: async (userId: string, id: string): Promise<boolean> => {
      const result = await db
        .deleteFrom("entry")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}

export type EntriesStore = ReturnType<typeof createEntriesStore>;
