import type { Kysely, Selectable } from "kysely";
import type { CarDb, CarTable } from "../db.ts";
import type { Car, CarFacts, CarState } from "../model.ts";
import { numberOf } from "./numbers.ts";

const carOf = (row: Selectable<CarTable>): Car => ({
  id: row.id,
  name: row.name,
  make: row.make,
  model: row.model,
  year: row.year,
  color: row.color,
  plate: row.plate,
  bodyType: row.body_type,
  engineCc: row.engine_cc,
  powerHp: row.power_hp,
  fuelType: row.fuel_type,
  tankLiters: row.tank_liters,
  initialOdometer: row.initial_odometer,
  currency: row.currency,
  isCurrent: row.is_current,
  archivedAt: row.archived_at,
  soldOn: row.sold_on,
  soldOdometer: row.sold_odometer,
  soldPrice: numberOf(row.sold_price),
  archiveNote: row.archive_note,
  createdAt: row.created_at,
});

const factColumns = (facts: CarFacts) => ({
  name: facts.name,
  make: facts.make,
  model: facts.model,
  year: facts.year,
  color: facts.color,
  plate: facts.plate,
  body_type: facts.bodyType,
  engine_cc: facts.engineCc,
  power_hp: facts.powerHp,
  fuel_type: facts.fuelType,
  tank_liters: facts.tankLiters,
  initial_odometer: facts.initialOdometer,
  currency: facts.currency,
});

const stateColumns = (state: CarState) => ({
  is_current: state.isCurrent,
  archived_at: state.archivedAt,
  sold_on: state.soldOn,
  sold_odometer: state.soldOdometer,
  sold_price: state.soldPrice,
  archive_note: state.archiveNote,
});

export function createCarStore(db: Kysely<CarDb>) {
  const owned = (userId: string) => db.selectFrom("car").selectAll().where("user_id", "=", userId);
  return {
    /** the current car first, the archived ones last */
    list: async (userId: string): Promise<Car[]> =>
      (
        await owned(userId)
          .orderBy("is_current", "desc")
          .orderBy((eb) => eb("archived_at", "is not", null))
          .orderBy("created_at")
          .orderBy("id")
          .execute()
      ).map(carOf),
    byId: async (userId: string, id: string): Promise<Car | null> => {
      const row = await owned(userId).where("id", "=", id).executeTakeFirst();
      return row ? carOf(row) : null;
    },
    insert: async (userId: string, facts: CarFacts): Promise<string> => {
      const row = await db
        .insertInto("car")
        .values({
          user_id: userId,
          ...factColumns(facts),
        })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },
    update: async (userId: string, id: string, facts: CarFacts): Promise<void> => {
      await db
        .updateTable("car")
        .set({ ...factColumns(facts), updated_at: new Date() })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },
    setState: async (userId: string, id: string, state: CarState): Promise<void> => {
      await db
        .updateTable("car")
        .set({ ...stateColumns(state), updated_at: new Date() })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },
    makeCurrent: async (userId: string, id: string | null): Promise<void> => {
      await db
        .updateTable("car")
        .set({ is_current: false })
        .where("user_id", "=", userId)
        .where("is_current", "=", true)
        .execute();
      if (id === null) return;
      await db
        .updateTable("car")
        .set({ is_current: true })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .where("archived_at", "is", null)
        .execute();
    },
    remove: async (userId: string, id: string): Promise<void> => {
      await db.deleteFrom("car").where("user_id", "=", userId).where("id", "=", id).execute();
    },
  };
}
