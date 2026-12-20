import type { Kysely, Selectable } from "kysely";
import { KBM_CLASSES } from "../../domain/osago/tariffs.ts";
import type { CarDb } from "../db.ts";
import type { Driver, DriverFields } from "../model.ts";

const driverOf = (row: Selectable<CarDb["driver"]>): Driver => ({
  id: row.id,
  name: row.name,
  birthDate: row.birth_date,
  licenseSince: row.license_since,
  kbmClass: KBM_CLASSES.find((item) => item === row.kbm_class) ?? null,
  kbmPeriodYear: row.kbm_period_year,
  isOwner: row.is_owner,
});

const columns = (fields: DriverFields) => ({
  name: fields.name,
  birth_date: fields.birthDate,
  license_since: fields.licenseSince,
  kbm_class: fields.kbmClass,
  kbm_period_year: fields.kbmPeriodYear,
  is_owner: fields.isOwner,
});

export function createDriverStore(db: Kysely<CarDb>) {
  const owned = (userId: string) =>
    db.selectFrom("driver").selectAll().where("user_id", "=", userId);
  return {
    list: async (userId: string): Promise<Driver[]> =>
      (await owned(userId).orderBy("is_owner", "desc").orderBy("created_at").execute()).map(
        driverOf,
      ),
    byId: async (userId: string, id: string): Promise<Driver | null> => {
      const row = await owned(userId).where("id", "=", id).executeTakeFirst();
      return row ? driverOf(row) : null;
    },
    insert: async (userId: string, fields: DriverFields): Promise<string> => {
      const row = await db
        .insertInto("driver")
        .values({ user_id: userId, ...columns(fields) })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },
    update: async (userId: string, id: string, fields: DriverFields): Promise<void> => {
      await db
        .updateTable("driver")
        .set({ ...columns(fields), updated_at: new Date() })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },
    remove: async (userId: string, id: string): Promise<void> => {
      await db.deleteFrom("driver").where("user_id", "=", userId).where("id", "=", id).execute();
    },
  };
}
