import type { Kysely, Selectable } from "kysely";
import type { CarDb } from "../db.ts";
import type { Payout, PayoutFields } from "../model.ts";
import { numberOf } from "./numbers.ts";

const payoutOf = (row: Selectable<CarDb["payout"]>): Payout => ({
  id: row.id,
  driverId: row.driver_id,
  carId: row.car_id,
  policyId: row.policy_id,
  paidOn: row.paid_on,
  amount: numberOf(row.amount),
  atFault: row.at_fault,
  note: row.note,
});

export function createPayoutStore(db: Kysely<CarDb>) {
  const owned = (userId: string) =>
    db.selectFrom("payout").selectAll().where("user_id", "=", userId);
  return {
    /** the latest first */
    list: async (userId: string): Promise<Payout[]> =>
      (await owned(userId).orderBy("paid_on", "desc").execute()).map(payoutOf),
    byId: async (userId: string, id: string): Promise<Payout | null> => {
      const row = await owned(userId).where("id", "=", id).executeTakeFirst();
      return row ? payoutOf(row) : null;
    },
    insert: async (userId: string, fields: PayoutFields): Promise<string> => {
      const row = await db
        .insertInto("payout")
        .values({
          user_id: userId,
          driver_id: fields.driverId,
          car_id: fields.carId,
          policy_id: fields.policyId,
          paid_on: fields.paidOn,
          amount: fields.amount,
          at_fault: fields.atFault,
          note: fields.note,
        })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },
    remove: async (userId: string, id: string): Promise<void> => {
      await db.deleteFrom("payout").where("user_id", "=", userId).where("id", "=", id).execute();
    },
  };
}
