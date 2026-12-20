import type { Kysely, Selectable } from "kysely";
import type { Entry, Workout } from "../../domain/model.ts";
import type { WorkoutStatus } from "../../shared/kinds.ts";
import type { SportDb } from "../db.ts";

export type EntryRecord = Pick<Entry, "exerciseId" | "sets" | "note">;

export type WorkoutRecord = Omit<Workout, "id" | "entries"> & { entries: EntryRecord[] };

export interface WorkoutFilter {
  /** from this day on */
  from?: string | undefined;
  /** before this day */
  to?: string | undefined;
  status?: WorkoutStatus | undefined;
}

const workoutOfRow = (row: Selectable<SportDb["workout"]>, entries: Entry[]): Workout => ({
  id: row.id,
  date: row.date,
  time: row.start_time,
  title: row.title,
  kind: row.kind,
  status: row.status,
  minutes: row.minutes,
  effort: row.effort,
  avgHr: row.avg_hr,
  maxHr: row.max_hr,
  note: row.note,
  programId: row.program_id,
  programDay: row.program_day,
  source: row.source,
  sourceKey: row.source_key,
  entries,
});

const columnsOf = (record: WorkoutRecord) => ({
  date: record.date,
  start_time: record.time,
  title: record.title,
  kind: record.kind,
  status: record.status,
  minutes: record.minutes,
  effort: record.effort,
  avg_hr: record.avgHr,
  max_hr: record.maxHr,
  note: record.note,
  program_id: record.programId,
  program_day: record.programDay,
  source: record.source,
  source_key: record.sourceKey,
});

export function createWorkoutStore(db: Kysely<SportDb>) {
  const own = (userId: string) =>
    db.selectFrom("workout").selectAll().where("user_id", "=", userId);

  const filled = async (
    userId: string,
    rows: Selectable<SportDb["workout"]>[],
  ): Promise<Workout[]> => {
    if (rows.length === 0) return [];
    const found = await db
      .selectFrom("entry")
      .innerJoin("exercise", "exercise.id", "entry.exercise_id")
      .select([
        "entry.workout_id",
        "entry.exercise_id",
        "entry.sets",
        "entry.note",
        "exercise.name",
        "exercise.kind",
      ])
      .where("entry.user_id", "=", userId)
      .where(
        "entry.workout_id",
        "in",
        rows.map((row) => row.id),
      )
      .orderBy("entry.position")
      .execute();
    const byWorkout = Map.groupBy(found, (row) => row.workout_id);
    return rows.map((row) =>
      workoutOfRow(
        row,
        (byWorkout.get(row.id) ?? []).map((entry) => ({
          exerciseId: entry.exercise_id,
          name: entry.name,
          kind: entry.kind,
          sets: entry.sets,
          note: entry.note,
        })),
      ),
    );
  };

  const writeEntries = async (
    userId: string,
    workoutId: string,
    entries: readonly EntryRecord[],
  ): Promise<void> => {
    if (entries.length === 0) return;
    await db
      .insertInto("entry")
      .values(
        entries.map((entry, position) => ({
          user_id: userId,
          workout_id: workoutId,
          exercise_id: entry.exerciseId,
          position,
          sets: JSON.stringify(entry.sets),
          note: entry.note,
        })),
      )
      .execute();
  };

  return {
    /** newest first */
    async list(userId: string, filter: WorkoutFilter = {}): Promise<Workout[]> {
      let query = own(userId);
      if (filter.from) query = query.where("date", ">=", filter.from);
      if (filter.to) query = query.where("date", "<", filter.to);
      if (filter.status) query = query.where("status", "=", filter.status);
      const rows = await query
        .orderBy("date", "desc")
        .orderBy("start_time", "desc")
        .orderBy("id", "desc")
        .execute();
      return filled(userId, rows);
    },

    async byIds(userId: string, ids: readonly string[]): Promise<Workout[]> {
      if (ids.length === 0) return [];
      return filled(userId, await own(userId).where("id", "in", ids).execute());
    },

    async get(userId: string, id: string): Promise<Workout | null> {
      const rows = await own(userId).where("id", "=", id).execute();
      return (await filled(userId, rows))[0] ?? null;
    },

    async bySource(userId: string, source: string, key: string): Promise<Workout | null> {
      const rows = await own(userId)
        .where("source", "=", source)
        .where("source_key", "=", key)
        .execute();
      return (await filled(userId, rows))[0] ?? null;
    },

    /** `id` brings back a deleted workout under the id links still point at */
    async insert(userId: string, record: WorkoutRecord, id?: string): Promise<string> {
      const row = await db
        .insertInto("workout")
        .values({ ...(id && { id }), user_id: userId, ...columnsOf(record) })
        .returning("id")
        .executeTakeFirstOrThrow();
      await writeEntries(userId, row.id, record.entries);
      return row.id;
    },

    async replace(userId: string, id: string, record: WorkoutRecord): Promise<void> {
      await db
        .updateTable("workout")
        .set(columnsOf(record))
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
      await db
        .deleteFrom("entry")
        .where("user_id", "=", userId)
        .where("workout_id", "=", id)
        .execute();
      await writeEntries(userId, id, record.entries);
    },

    async remove(userId: string, id: string): Promise<boolean> {
      const result = await db
        .deleteFrom("workout")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
