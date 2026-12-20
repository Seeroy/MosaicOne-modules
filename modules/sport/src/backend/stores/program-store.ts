import type { Kysely, Selectable } from "kysely";
import type { Program } from "../../domain/model.ts";
import type { SportDb } from "../db.ts";

const programOfRow = (row: Selectable<SportDb["program"]>): Program => ({
  id: row.id,
  name: row.name,
  note: row.note,
  active: row.active,
  days: row.days,
});

const columnsOf = ({ name, note, active, days }: Omit<Program, "id">) => ({
  name,
  note,
  active,
  days: JSON.stringify(days),
});

export function createProgramStore(db: Kysely<SportDb>) {
  const own = (userId: string) =>
    db.selectFrom("program").selectAll().where("user_id", "=", userId);

  const retire = async (userId: string): Promise<void> => {
    await db.updateTable("program").set({ active: false }).where("user_id", "=", userId).execute();
  };

  return {
    /** the active one first */
    async list(userId: string): Promise<Program[]> {
      const rows = await own(userId).orderBy("active", "desc").orderBy("name").execute();
      return rows.map(programOfRow);
    },

    async get(userId: string, id: string): Promise<Program | null> {
      const row = await own(userId).where("id", "=", id).executeTakeFirst();
      return row ? programOfRow(row) : null;
    },

    async insert(userId: string, program: Omit<Program, "id">, id?: string): Promise<string> {
      if (program.active) await retire(userId);
      const row = await db
        .insertInto("program")
        .values({ ...(id && { id }), user_id: userId, ...columnsOf(program) })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async replace(userId: string, { id, ...program }: Program): Promise<void> {
      if (program.active) await retire(userId);
      await db
        .updateTable("program")
        .set(columnsOf(program))
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async remove(userId: string, id: string): Promise<boolean> {
      const result = await db
        .deleteFrom("program")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
