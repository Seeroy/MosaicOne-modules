import type { Kysely, Selectable } from "kysely";
import type { Homework } from "../../domain/board.ts";
import type { DueMode, LessonKind } from "../../shared/states.ts";
import type { StudyDb } from "../db.ts";

const homeworkOfRow = (row: Selectable<StudyDb["homework"]>): Homework => ({
  id: row.id,
  subjectId: row.subject_id,
  text: row.text,
  mode: row.mode,
  dueOn: row.due_on,
  after: row.after_on,
  lessonKind: row.lesson_kind,
  done: row.done_at !== null,
  doneDue: row.done_due,
  doneAt: row.done_at?.toISOString() ?? null,
});

export interface DueFields {
  mode: DueMode;
  dueOn: string | null;
  after: string | null;
  lessonKind: LessonKind | null;
}

export interface HomeworkFields extends DueFields {
  subjectId: string;
  text: string;
}

const columnsOf = (fields: Partial<HomeworkFields>) => ({
  ...(fields.subjectId !== undefined && { subject_id: fields.subjectId }),
  ...(fields.text !== undefined && { text: fields.text }),
  ...(fields.mode !== undefined && { mode: fields.mode }),
  ...(fields.dueOn !== undefined && { due_on: fields.dueOn }),
  ...(fields.after !== undefined && { after_on: fields.after }),
  ...(fields.lessonKind !== undefined && { lesson_kind: fields.lessonKind }),
});

export function createHomeworkStore(db: Kysely<StudyDb>) {
  const own = (userId: string) =>
    db.selectFrom("homework").selectAll().where("user_id", "=", userId);

  return {
    async list(userId: string): Promise<Homework[]> {
      return (await own(userId).orderBy("created_at").orderBy("id").execute()).map(homeworkOfRow);
    },

    async get(userId: string, id: string): Promise<Homework | null> {
      const row = await own(userId).where("id", "=", id).executeTakeFirst();
      return row ? homeworkOfRow(row) : null;
    },

    async add(userId: string, fields: HomeworkFields): Promise<Homework> {
      const row = await db
        .insertInto("homework")
        .values({
          user_id: userId,
          subject_id: fields.subjectId,
          text: fields.text,
          mode: fields.mode,
          due_on: fields.dueOn,
          after_on: fields.after,
          lesson_kind: fields.lessonKind,
          done_at: null,
          done_due: null,
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      return homeworkOfRow(row);
    },

    async update(userId: string, id: string, fields: Partial<HomeworkFields>): Promise<void> {
      const columns = columnsOf(fields);
      if (Object.keys(columns).length === 0) return;
      await db
        .updateTable("homework")
        .set(columns)
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    /** `at` null opens it again */
    async setDone(userId: string, id: string, at: Date | null, due: string | null): Promise<void> {
      await db
        .updateTable("homework")
        .set({ done_at: at, done_due: due })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async remove(userId: string, ids: readonly string[]): Promise<number> {
      if (ids.length === 0) return 0;
      const done = await db
        .deleteFrom("homework")
        .where("user_id", "=", userId)
        .where("id", "in", ids)
        .executeTakeFirst();
      return Number(done.numDeletedRows);
    },
  };
}
