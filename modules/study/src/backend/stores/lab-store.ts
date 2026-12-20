import type { Kysely, Selectable } from "kysely";
import type { Lab } from "../../domain/board.ts";
import type { LabStatus } from "../../shared/states.ts";
import type { StudyDb } from "../db.ts";

const labOfRow = (row: Selectable<StudyDb["lab"]>): Lab => ({
  id: row.id,
  subjectId: row.subject_id,
  title: row.title,
  status: row.status,
  dueOn: row.due_on,
  note: row.note,
  submittedOn: row.submitted_on,
});

export interface LabFields {
  title: string;
  status: LabStatus;
  dueOn: string | null;
  note: string;
  submittedOn: string | null;
  /** what the tick of the calendar goes back to */
  previousStatus: LabStatus | null;
}

const columnsOf = (fields: Partial<LabFields>) => ({
  ...(fields.title !== undefined && { title: fields.title }),
  ...(fields.status !== undefined && { status: fields.status }),
  ...(fields.dueOn !== undefined && { due_on: fields.dueOn }),
  ...(fields.note !== undefined && { note: fields.note }),
  ...(fields.submittedOn !== undefined && { submitted_on: fields.submittedOn }),
  ...(fields.previousStatus !== undefined && { previous_status: fields.previousStatus }),
});

export function createLabStore(db: Kysely<StudyDb>) {
  const own = (userId: string) => db.selectFrom("lab").selectAll().where("user_id", "=", userId);

  return {
    async list(userId: string): Promise<Lab[]> {
      return (await own(userId).orderBy("created_at").orderBy("id").execute()).map(labOfRow);
    },

    async get(
      userId: string,
      id: string,
    ): Promise<(Lab & { previousStatus: LabStatus | null }) | null> {
      const row = await own(userId).where("id", "=", id).executeTakeFirst();
      return row ? { ...labOfRow(row), previousStatus: row.previous_status } : null;
    },

    async add(
      userId: string,
      subjectId: string,
      titles: readonly string[],
      dueOn: string | null,
    ): Promise<Lab[]> {
      const added: Lab[] = [];
      // one by one, so the order of the list is the order they were named in
      for (const title of titles) {
        const row = await db
          .insertInto("lab")
          .values({
            user_id: userId,
            subject_id: subjectId,
            title,
            due_on: dueOn,
            previous_status: null,
            submitted_on: null,
            created_at: new Date(),
          })
          .returningAll()
          .executeTakeFirstOrThrow();
        added.push(labOfRow(row));
      }
      return added;
    },

    async update(userId: string, id: string, fields: Partial<LabFields>): Promise<void> {
      const columns = columnsOf(fields);
      if (Object.keys(columns).length === 0) return;
      await db
        .updateTable("lab")
        .set(columns)
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async remove(userId: string, ids: readonly string[]): Promise<number> {
      if (ids.length === 0) return 0;
      const done = await db
        .deleteFrom("lab")
        .where("user_id", "=", userId)
        .where("id", "in", ids)
        .executeTakeFirst();
      return Number(done.numDeletedRows);
    },
  };
}
