import type { Kysely, Selectable } from "kysely";
import type { CarDb } from "../db.ts";
import type { StoredFile } from "../model.ts";

const fileOf = (row: Selectable<CarDb["file"]>): StoredFile => ({
  id: row.id,
  carId: row.car_id,
  entryId: row.entry_id,
  policyId: row.policy_id,
  role: row.role,
  artifactId: row.artifact_id,
  origin: row.origin,
  name: row.name,
  mime: row.mime,
});

export function createFileStore(db: Kysely<CarDb>) {
  const owned = (userId: string) => db.selectFrom("file").selectAll().where("user_id", "=", userId);
  return {
    ofEntry: async (userId: string, entryId: string): Promise<StoredFile[]> =>
      (await owned(userId).where("entry_id", "=", entryId).orderBy("created_at").execute()).map(
        fileOf,
      ),
    ofCar: async (userId: string, carId: string): Promise<StoredFile[]> =>
      (await owned(userId).where("car_id", "=", carId).execute()).map(fileOf),
    ofPolicy: async (userId: string, policyId: string): Promise<StoredFile[]> =>
      (await owned(userId).where("policy_id", "=", policyId).orderBy("created_at").execute()).map(
        fileOf,
      ),
    /** the papers of every policy of a car, for the screen of insurance */
    ofPolicies: async (userId: string, carId: string): Promise<StoredFile[]> =>
      (
        await owned(userId)
          .where("car_id", "=", carId)
          .where("role", "=", "policy")
          .orderBy("created_at")
          .execute()
      ).map(fileOf),
    byId: async (userId: string, id: string): Promise<StoredFile | null> => {
      const row = await owned(userId).where("id", "=", id).executeTakeFirst();
      return row ? fileOf(row) : null;
    },
    /** whether anything still holds the artifact */
    holds: async (userId: string, artifactId: string): Promise<boolean> =>
      (await owned(userId).where("artifact_id", "=", artifactId).limit(1).executeTakeFirst()) !==
      undefined,
    /** the same file on the same record is kept once, a car has one photo */
    add: async (
      userId: string,
      file: Omit<StoredFile, "id" | "policyId"> & { policyId?: string | null },
    ): Promise<string | null> => {
      if (file.role === "photo") {
        await db
          .deleteFrom("file")
          .where("user_id", "=", userId)
          .where("car_id", "=", file.carId)
          .where("role", "=", "photo")
          .execute();
      }
      const row = await db
        .insertInto("file")
        .values({
          user_id: userId,
          car_id: file.carId,
          entry_id: file.entryId,
          policy_id: file.policyId ?? null,
          role: file.role,
          artifact_id: file.artifactId,
          origin: file.origin,
          name: file.name.slice(0, 300),
          mime: file.mime,
        })
        .onConflict((conflict) => conflict.doNothing())
        .returning("id")
        .executeTakeFirst();
      return row?.id ?? null;
    },
    remove: async (userId: string, id: string): Promise<void> => {
      await db.deleteFrom("file").where("user_id", "=", userId).where("id", "=", id).execute();
    },
  };
}
