import type { Kysely, Selectable } from "kysely";
import type { WheelPosition } from "../../shared/kinds.ts";
import type { CarDb } from "../db.ts";
import type { MountRow, TireSet, TireSetFields, Wheel } from "../model.ts";

const setOf = (row: Selectable<CarDb["tire_set"]>): TireSet => ({
  id: row.id,
  carId: row.car_id,
  brand: row.brand,
  model: row.model,
  size: row.size,
  season: row.season,
  studded: row.studded,
  dotWeek: row.dot_week,
  dotYear: row.dot_year,
  initialMileage: row.initial_mileage,
  status: row.status,
  retiredAt: row.retired_at,
  retiredReason: row.retired_reason,
  storage: row.storage,
  note: row.note,
});

const columns = (fields: TireSetFields) => ({
  car_id: fields.carId,
  brand: fields.brand,
  model: fields.model,
  size: fields.size,
  season: fields.season,
  studded: fields.studded,
  dot_week: fields.dotWeek,
  dot_year: fields.dotYear,
  initial_mileage: fields.initialMileage,
  status: fields.status,
  retired_at: fields.retiredAt,
  retired_reason: fields.retiredReason,
  storage: fields.storage,
  note: fields.note,
});

const mountOf = (row: Selectable<CarDb["tire_mount"]>): MountRow => ({
  id: row.id,
  setId: row.set_id,
  mountedAt: row.mounted_at,
  mountedOdometer: row.mounted_odometer,
  removedAt: row.removed_at,
  removedOdometer: row.removed_odometer,
});

export function createTireStore(db: Kysely<CarDb>) {
  const sets = (userId: string) =>
    db.selectFrom("tire_set").selectAll().where("user_id", "=", userId);
  return {
    sets: async (userId: string, carId: string): Promise<TireSet[]> =>
      (await sets(userId).where("car_id", "=", carId).orderBy("created_at").execute()).map(setOf),
    set: async (userId: string, id: string): Promise<TireSet | null> => {
      const row = await sets(userId).where("id", "=", id).executeTakeFirst();
      return row ? setOf(row) : null;
    },
    insert: async (userId: string, fields: TireSetFields): Promise<string> => {
      const row = await db
        .insertInto("tire_set")
        .values({
          user_id: userId,
          ...columns(fields),
        })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },
    update: async (userId: string, set: TireSet): Promise<void> => {
      await db
        .updateTable("tire_set")
        .set({ ...columns(set), updated_at: new Date() })
        .where("user_id", "=", userId)
        .where("id", "=", set.id)
        .execute();
    },
    remove: async (userId: string, id: string): Promise<void> => {
      await db.deleteFrom("tire_set").where("user_id", "=", userId).where("id", "=", id).execute();
    },
    /** the stays of every set of a car, the newest first */
    mounts: async (userId: string, carId: string): Promise<MountRow[]> =>
      (
        await db
          .selectFrom("tire_mount")
          .innerJoin("tire_set", "tire_set.id", "tire_mount.set_id")
          .selectAll("tire_mount")
          .where("tire_mount.user_id", "=", userId)
          .where("tire_set.car_id", "=", carId)
          .orderBy("mounted_at", "desc")
          .execute()
      ).map(mountOf),
    mount: async (userId: string, mount: Omit<MountRow, "id">): Promise<void> => {
      await db
        .insertInto("tire_mount")
        .values({
          user_id: userId,
          set_id: mount.setId,
          mounted_at: mount.mountedAt,
          mounted_odometer: mount.mountedOdometer,
          removed_at: mount.removedAt,
          removed_odometer: mount.removedOdometer,
        })
        .execute();
    },
    /** moves the day a stay began */
    setMountedAt: async (userId: string, id: string, at: Date): Promise<void> => {
      await db
        .updateTable("tire_mount")
        .set({ mounted_at: at })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },
    /** closes or opens a stay again */
    setRemoval: async (
      userId: string,
      id: string,
      removal: Pick<MountRow, "removedAt" | "removedOdometer">,
    ): Promise<void> => {
      await db
        .updateTable("tire_mount")
        .set({ removed_at: removal.removedAt, removed_odometer: removal.removedOdometer })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },
    wheels: async (userId: string, setIds: readonly string[]): Promise<Wheel[]> => {
      if (setIds.length === 0) return [];
      const rows = await db
        .selectFrom("tire_wheel")
        .selectAll()
        .where("user_id", "=", userId)
        .where("set_id", "in", [...setIds])
        .execute();
      return rows.map((row) => ({
        setId: row.set_id,
        position: row.position,
        dotWeek: row.dot_week,
        dotYear: row.dot_year,
        note: row.note,
      }));
    },
    saveWheel: async (userId: string, wheel: Wheel): Promise<void> => {
      const values = { dot_week: wheel.dotWeek, dot_year: wheel.dotYear, note: wheel.note };
      await db
        .insertInto("tire_wheel")
        .values({ user_id: userId, set_id: wheel.setId, position: wheel.position, ...values })
        .onConflict((conflict) => conflict.columns(["set_id", "position"]).doUpdateSet(values))
        .execute();
    },
    removeWheel: async (userId: string, setId: string, position: WheelPosition): Promise<void> => {
      await db
        .deleteFrom("tire_wheel")
        .where("user_id", "=", userId)
        .where("set_id", "=", setId)
        .where("position", "=", position)
        .execute();
    },
  };
}
