import type { Kysely, Selectable } from "kysely";
import type { CarDb } from "../db.ts";
import type { Policy, PolicyFields } from "../model.ts";
import { numberOf } from "./numbers.ts";

const policyOf = (row: Selectable<CarDb["policy"]>, driverIds: string[]): Policy => ({
  id: row.id,
  carId: row.car_id,
  kind: row.kind,
  insurer: row.insurer,
  number: row.number,
  startsOn: row.starts_on,
  endsOn: row.ends_on,
  premium: numberOf(row.premium),
  unlimitedDrivers: row.unlimited_drivers,
  usageMonths: row.usage_months,
  territory: row.territory,
  kt: numberOf(row.kt),
  sumInsured: numberOf(row.sum_insured),
  franchise: numberOf(row.franchise),
  note: row.note,
  driverIds,
});

const columns = (fields: PolicyFields) => ({
  car_id: fields.carId,
  kind: fields.kind,
  insurer: fields.insurer,
  number: fields.number,
  starts_on: fields.startsOn,
  ends_on: fields.endsOn,
  premium: fields.premium,
  unlimited_drivers: fields.unlimitedDrivers,
  usage_months: fields.usageMonths,
  territory: fields.territory,
  kt: fields.kt,
  sum_insured: fields.sumInsured,
  franchise: fields.franchise,
  note: fields.note,
});

export function createPolicyStore(db: Kysely<CarDb>) {
  const owned = (userId: string) =>
    db.selectFrom("policy").selectAll().where("user_id", "=", userId);

  const withDrivers = async (
    userId: string,
    rows: Selectable<CarDb["policy"]>[],
  ): Promise<Policy[]> => {
    if (rows.length === 0) return [];
    const links = await db
      .selectFrom("policy_driver")
      .select(["policy_id", "driver_id"])
      .where("user_id", "=", userId)
      .where(
        "policy_id",
        "in",
        rows.map((row) => row.id),
      )
      .execute();
    return rows.map((row) =>
      policyOf(
        row,
        links.filter((link) => link.policy_id === row.id).map((link) => link.driver_id),
      ),
    );
  };

  const setDrivers = async (
    userId: string,
    policyId: string,
    driverIds: readonly string[],
  ): Promise<void> => {
    await db
      .deleteFrom("policy_driver")
      .where("user_id", "=", userId)
      .where("policy_id", "=", policyId)
      .execute();
    if (driverIds.length === 0) return;
    await db
      .insertInto("policy_driver")
      .values(driverIds.map((id) => ({ user_id: userId, policy_id: policyId, driver_id: id })))
      .execute();
  };

  return {
    /** the latest cover first */
    list: async (userId: string, carId: string): Promise<Policy[]> =>
      withDrivers(
        userId,
        await owned(userId)
          .where("car_id", "=", carId)
          .orderBy("ends_on", "desc")
          .orderBy("created_at", "desc")
          .execute(),
      ),
    byId: async (userId: string, id: string): Promise<Policy | null> => {
      const rows = await owned(userId).where("id", "=", id).execute();
      return (await withDrivers(userId, rows))[0] ?? null;
    },
    insert: async (
      userId: string,
      fields: PolicyFields,
      driverIds: readonly string[],
    ): Promise<string> => {
      const row = await db
        .insertInto("policy")
        .values({ user_id: userId, ...columns(fields) })
        .returning("id")
        .executeTakeFirstOrThrow();
      await setDrivers(userId, row.id, driverIds);
      return row.id;
    },
    update: async (
      userId: string,
      id: string,
      fields: PolicyFields,
      driverIds: readonly string[],
    ): Promise<void> => {
      await db
        .updateTable("policy")
        .set({ ...columns(fields), updated_at: new Date() })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
      await setDrivers(userId, id, driverIds);
    },
    remove: async (userId: string, id: string): Promise<void> => {
      await db.deleteFrom("policy").where("user_id", "=", userId).where("id", "=", id).execute();
    },
  };
}
