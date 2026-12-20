import type { Kysely, Selectable } from "kysely";
import type { Subject } from "../../domain/board.ts";
import { nameKey } from "../../shared/names.ts";
import type { StudyDb } from "../db.ts";

const subjectOfRow = (row: Selectable<StudyDb["subject"]>): Subject => ({
  id: row.id,
  name: row.name,
  teacher: row.teacher,
  aliases: row.aliases,
  archived: row.archived,
});

/** the tables whose rows belong to a subject */
const HOLDERS = ["lab", "homework", "lesson", "attachment", "upload", "subject_link"] as const;

export interface SubjectFields {
  name: string;
  teacher: string;
  aliases: string[];
  archived: boolean;
}

export function createSubjectStore(db: Kysely<StudyDb>) {
  const own = (userId: string) =>
    db.selectFrom("subject").selectAll().where("user_id", "=", userId);

  return {
    async list(userId: string): Promise<Subject[]> {
      return (await own(userId).orderBy("key").execute()).map(subjectOfRow);
    },

    async get(userId: string, id: string): Promise<Subject | null> {
      const row = await own(userId).where("id", "=", id).executeTakeFirst();
      return row ? subjectOfRow(row) : null;
    },

    /** a subject of the same name may have appeared meanwhile, which is then the one returned */
    async add(userId: string, fields: Partial<SubjectFields> & { name: string }): Promise<Subject> {
      const key = nameKey(fields.name);
      await db
        .insertInto("subject")
        .values({ ...fields, user_id: userId, key })
        .onConflict((conflict) => conflict.columns(["user_id", "key"]).doNothing())
        .execute();
      return subjectOfRow(await own(userId).where("key", "=", key).executeTakeFirstOrThrow());
    },

    async update(userId: string, id: string, fields: Partial<SubjectFields>): Promise<void> {
      if (Object.keys(fields).length === 0) return;
      await db
        .updateTable("subject")
        .set({ ...fields, ...(fields.name !== undefined && { key: nameKey(fields.name) }) })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async remove(userId: string, id: string): Promise<boolean> {
      const done = await db
        .deleteFrom("subject")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return done.numDeletedRows > 0n;
    },

    /** leaves a subject alone that holds anything */
    async removeEmpty(userId: string, id: string): Promise<boolean> {
      let query = db.deleteFrom("subject").where("user_id", "=", userId).where("id", "=", id);
      for (const table of HOLDERS) {
        query = query.where(
          "id",
          "not in",
          db.selectFrom(table).select("subject_id").where("user_id", "=", userId),
        );
      }
      return (await query.executeTakeFirst()).numDeletedRows > 0n;
    },

    /** moves everything of one subject into another and drops the empty one */
    async merge(userId: string, fromId: string, into: Subject): Promise<void> {
      await db.transaction().execute(async (tx) => {
        for (const table of HOLDERS) {
          await tx
            .updateTable(table)
            .set({ subject_id: into.id })
            .where("user_id", "=", userId)
            .where("subject_id", "=", fromId)
            .execute();
        }
        await tx
          .deleteFrom("subject")
          .where("user_id", "=", userId)
          .where("id", "=", fromId)
          .execute();
        await tx
          .updateTable("subject")
          .set({ aliases: into.aliases, teacher: into.teacher })
          .where("user_id", "=", userId)
          .where("id", "=", into.id)
          .execute();
      });
    },
  };
}
