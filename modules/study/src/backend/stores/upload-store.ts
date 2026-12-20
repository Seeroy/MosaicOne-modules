import type { Kysely, Selectable } from "kysely";
import type { FileRole } from "../../shared/states.ts";
import type { StudyDb } from "../db.ts";
import type { Place } from "./file-store.ts";

export interface Upload extends Place {
  id: string;
  role: FileRole;
  name: string;
  mime: string;
  bytes: number;
  chunks: number;
}

const uploadOfRow = (row: Selectable<StudyDb["upload"]>): Upload => ({
  id: row.id,
  subjectId: row.subject_id,
  labId: row.lab_id,
  homeworkId: row.homework_id,
  role: row.role,
  name: row.name,
  mime: row.mime,
  bytes: row.bytes,
  chunks: row.chunks,
});

/** an upload nobody finished is dropped after a day */
const STALE_MS = 24 * 60 * 60_000;

export function createUploadStore(db: Kysely<StudyDb>) {
  return {
    async create(userId: string, upload: Omit<Upload, "id">, now: Date): Promise<Upload> {
      await db
        .deleteFrom("upload")
        .where("user_id", "=", userId)
        .where("created_at", "<", new Date(now.getTime() - STALE_MS))
        .execute();
      const row = await db
        .insertInto("upload")
        .values({
          user_id: userId,
          subject_id: upload.subjectId,
          lab_id: upload.labId,
          homework_id: upload.homeworkId,
          role: upload.role,
          name: upload.name,
          mime: upload.mime,
          bytes: upload.bytes,
          chunks: upload.chunks,
          created_at: now,
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      return uploadOfRow(row);
    },

    async get(userId: string, id: string): Promise<Upload | null> {
      const row = await db
        .selectFrom("upload")
        .selectAll()
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return row ? uploadOfRow(row) : null;
    },

    /** a piece sent again replaces the earlier one */
    async put(uploadId: string, n: number, data: Uint8Array): Promise<void> {
      await db
        .insertInto("upload_chunk")
        .values({ upload_id: uploadId, n, data })
        .onConflict((conflict) => conflict.columns(["upload_id", "n"]).doUpdateSet({ data }))
        .execute();
    },

    async read(uploadId: string): Promise<Uint8Array[]> {
      const rows = await db
        .selectFrom("upload_chunk")
        .select("data")
        .where("upload_id", "=", uploadId)
        .orderBy("n")
        .execute();
      return rows.map((row) => row.data);
    },

    async remove(userId: string, id: string): Promise<void> {
      await db.deleteFrom("upload").where("user_id", "=", userId).where("id", "=", id).execute();
    },
  };
}
