import type { Kysely, Selectable } from "kysely";
import type { Lesson } from "../../domain/lessons.ts";
import type { LessonKind } from "../../shared/states.ts";
import type { StudyDb } from "../db.ts";

const lessonOfRow = (row: Selectable<StudyDb["lesson"]>): Lesson => ({
  id: row.id,
  subjectId: row.subject_id,
  date: row.date,
  start: row.start_time,
  end: row.end_time,
  kind: row.kind,
  source: row.source,
});

export interface NewLesson {
  subjectId: string;
  date: string;
  start: string | null;
  end: string | null;
  kind: LessonKind | null;
}

const columnsOf = (userId: string, source: string, lesson: NewLesson) => ({
  user_id: userId,
  source,
  subject_id: lesson.subjectId,
  date: lesson.date,
  start_time: lesson.start,
  end_time: lesson.end,
  kind: lesson.kind,
});

export interface Source {
  id: string;
  label: string;
  syncedAt: Date;
  lessons: number;
}

export function createLessonStore(db: Kysely<StudyDb>) {
  const own = (userId: string) => db.selectFrom("lesson").selectAll().where("user_id", "=", userId);

  return {
    async list(userId: string): Promise<Lesson[]> {
      return (await own(userId).orderBy("date").orderBy("start_time").execute()).map(lessonOfRow);
    },

    async get(userId: string, id: string): Promise<Lesson | null> {
      const row = await own(userId).where("id", "=", id).executeTakeFirst();
      return row ? lessonOfRow(row) : null;
    },

    async add(userId: string, source: string, lessons: readonly NewLesson[]): Promise<string[]> {
      if (lessons.length === 0) return [];
      const rows = await db
        .insertInto("lesson")
        .values(lessons.map((lesson) => columnsOf(userId, source, lesson)))
        .returning("id")
        .execute();
      return rows.map((row) => row.id);
    },

    async remove(userId: string, ids: readonly string[]): Promise<number> {
      if (ids.length === 0) return 0;
      const done = await db
        .deleteFrom("lesson")
        .where("user_id", "=", userId)
        .where("id", "in", ids)
        .executeTakeFirst();
      return Number(done.numDeletedRows);
    },

    /** puts the lessons of a package in place of what it pushed before for the period */
    async replace(
      userId: string,
      source: { id: string; label: string },
      period: { from: string; to: string | null },
      lessons: readonly NewLesson[],
      at: Date,
    ): Promise<void> {
      await db.transaction().execute(async (tx) => {
        await tx
          .insertInto("source")
          .values({ user_id: userId, id: source.id, label: source.label, synced_at: at })
          .onConflict((conflict) =>
            conflict.columns(["user_id", "id"]).doUpdateSet({ label: source.label, synced_at: at }),
          )
          .execute();
        let gone = tx
          .deleteFrom("lesson")
          .where("user_id", "=", userId)
          .where("source", "=", source.id)
          .where("date", ">=", period.from);
        if (period.to !== null) gone = gone.where("date", "<=", period.to);
        await gone.execute();
        // a long semester goes in pieces, one statement has a limit of parameters
        for (let n = 0; n < lessons.length; n += 500) {
          await tx
            .insertInto("lesson")
            .values(lessons.slice(n, n + 500).map((item) => columnsOf(userId, source.id, item)))
            .execute();
        }
      });
    },

    async sources(userId: string): Promise<Source[]> {
      const rows = await db
        .selectFrom("source")
        .leftJoin("lesson", (join) =>
          join
            .onRef("lesson.user_id", "=", "source.user_id")
            .onRef("lesson.source", "=", "source.id"),
        )
        .select(["source.id", "source.label", "source.synced_at"])
        .select((eb) => eb.fn.count("lesson.id").as("lessons"))
        .where("source.user_id", "=", userId)
        .groupBy(["source.id", "source.label", "source.synced_at"])
        .orderBy("source.label")
        .execute();
      return rows.map((row) => ({
        id: row.id,
        label: row.label,
        syncedAt: row.synced_at,
        lessons: Number(row.lessons),
      }));
    },

    /** forgets a package: its lessons and what it calls the subjects; the subjects stay */
    async dropSource(userId: string, id: string): Promise<boolean> {
      return db.transaction().execute(async (tx) => {
        await tx
          .deleteFrom("lesson")
          .where("user_id", "=", userId)
          .where("source", "=", id)
          .execute();
        await tx
          .deleteFrom("subject_link")
          .where("user_id", "=", userId)
          .where("source", "=", id)
          .execute();
        const done = await tx
          .deleteFrom("source")
          .where("user_id", "=", userId)
          .where("id", "=", id)
          .executeTakeFirst();
        return done.numDeletedRows > 0n;
      });
    },

    async links(userId: string, source: string): Promise<Map<string, string>> {
      const rows = await db
        .selectFrom("subject_link")
        .select(["key", "subject_id"])
        .where("user_id", "=", userId)
        .where("source", "=", source)
        .execute();
      return new Map(rows.map((row) => [row.key, row.subject_id]));
    },

    async link(userId: string, source: string, key: string, subjectId: string): Promise<void> {
      await db
        .insertInto("subject_link")
        .values({ user_id: userId, source, key, subject_id: subjectId })
        .onConflict((conflict) =>
          conflict.columns(["user_id", "source", "key"]).doUpdateSet({ subject_id: subjectId }),
        )
        .execute();
    },

    async calendar(userId: string): Promise<string | null> {
      const row = await db
        .selectFrom("preference")
        .select("calendar_id")
        .where("user_id", "=", userId)
        .executeTakeFirst();
      return row?.calendar_id ?? null;
    },

    async setCalendar(userId: string, calendarId: string | null): Promise<void> {
      await db
        .insertInto("preference")
        .values({ user_id: userId, calendar_id: calendarId })
        .onConflict((conflict) =>
          conflict.column("user_id").doUpdateSet({ calendar_id: calendarId }),
        )
        .execute();
    },
  };
}
