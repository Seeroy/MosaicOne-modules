import type { Kysely, Selectable } from "kysely";
import type { Attachment } from "../../domain/board.ts";
import type { FileRole } from "../../shared/states.ts";
import type { StudyDb } from "../db.ts";

const attachmentOfRow = (row: Selectable<StudyDb["attachment"]>): Attachment => ({
  id: row.id,
  subjectId: row.subject_id,
  labId: row.lab_id,
  homeworkId: row.homework_id,
  role: row.role,
  artifactId: row.artifact_id,
  name: row.name,
});

/** where a file belongs: a subject, and under it maybe a lab or a homework */
export interface Place {
  subjectId: string;
  labId: string | null;
  homeworkId: string | null;
}

export interface NewAttachment extends Place {
  role: FileRole;
  artifactId: string;
  name: string;
}

export function createFileStore(db: Kysely<StudyDb>) {
  const own = (userId: string) =>
    db.selectFrom("attachment").selectAll().where("user_id", "=", userId);

  return {
    async list(userId: string): Promise<Attachment[]> {
      return (await own(userId).orderBy("created_at").orderBy("id").execute()).map(attachmentOfRow);
    },

    async get(userId: string, id: string): Promise<Attachment | null> {
      const row = await own(userId).where("id", "=", id).executeTakeFirst();
      return row ? attachmentOfRow(row) : null;
    },

    async add(userId: string, file: NewAttachment): Promise<string> {
      const row = await db
        .insertInto("attachment")
        .values({
          user_id: userId,
          subject_id: file.subjectId,
          lab_id: file.labId,
          homework_id: file.homeworkId,
          role: file.role,
          artifact_id: file.artifactId,
          name: file.name,
        })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async remove(userId: string, ids: readonly string[]): Promise<number> {
      if (ids.length === 0) return 0;
      const done = await db
        .deleteFrom("attachment")
        .where("user_id", "=", userId)
        .where("id", "in", ids)
        .executeTakeFirst();
      return Number(done.numDeletedRows);
    },

    /** a homework moved to another subject takes its files along */
    async moveHomework(userId: string, homeworkId: string, subjectId: string): Promise<void> {
      await db
        .updateTable("attachment")
        .set({ subject_id: subjectId })
        .where("user_id", "=", userId)
        .where("homework_id", "=", homeworkId)
        .execute();
    },
  };
}
