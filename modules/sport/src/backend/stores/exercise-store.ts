import type { Kysely, Selectable } from "kysely";
import type { Exercise } from "../../domain/model.ts";
import { nameKey } from "../../shared/names.ts";
import type { SportDb } from "../db.ts";

const exerciseOfRow = (row: Selectable<SportDb["exercise"]>): Exercise => ({
  id: row.id,
  name: row.name,
  kind: row.kind,
  aliases: row.aliases,
});

export function createExerciseStore(db: Kysely<SportDb>) {
  const own = (userId: string) =>
    db.selectFrom("exercise").selectAll().where("user_id", "=", userId);

  return {
    async list(userId: string): Promise<Exercise[]> {
      return (await own(userId).orderBy("name").execute()).map(exerciseOfRow);
    },

    async get(userId: string, id: string): Promise<Exercise | null> {
      const row = await own(userId).where("id", "=", id).executeTakeFirst();
      return row ? exerciseOfRow(row) : null;
    },

    async add(userId: string, fields: Omit<Exercise, "id">): Promise<Exercise> {
      const key = nameKey(fields.name);
      await db
        .insertInto("exercise")
        .values({ user_id: userId, key, ...fields })
        .onConflict((conflict) => conflict.columns(["user_id", "key"]).doNothing())
        .execute();
      return exerciseOfRow(await own(userId).where("key", "=", key).executeTakeFirstOrThrow());
    },

    async update(userId: string, exercise: Exercise): Promise<void> {
      const { id, name, kind, aliases } = exercise;
      await db
        .updateTable("exercise")
        .set({ name, kind, aliases, key: nameKey(name) })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    /** every set of `from` becomes one of `into`, and `from` leaves the catalogue */
    async absorb(userId: string, from: string, into: string): Promise<void> {
      await db
        .updateTable("entry")
        .set({ exercise_id: into })
        .where("user_id", "=", userId)
        .where("exercise_id", "=", from)
        .execute();
      await db
        .deleteFrom("exercise")
        .where("user_id", "=", userId)
        .where("id", "=", from)
        .execute();
    },
  };
}
