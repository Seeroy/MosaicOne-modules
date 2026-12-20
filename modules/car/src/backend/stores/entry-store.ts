import { likePattern } from "@mosaic/sdk";
import type { Kysely, Selectable } from "kysely";
import type { EntryType } from "../../shared/kinds.ts";
import type { CarDb, EntryTable } from "../db.ts";
import type { Entry, EntryFields, Item } from "../model.ts";
import { numberOf } from "./numbers.ts";

export interface EntryFilter {
  carId?: string | undefined;
  type?: EntryType | undefined;
  from?: Date | undefined;
  to?: Date | undefined;
  query?: string | undefined;
  ids?: readonly string[] | undefined;
}

const CHUNK = 500;

const entryOf = (row: Selectable<EntryTable>, items: Item[]): Entry => ({
  id: row.id,
  carId: row.car_id,
  type: row.type,
  at: row.occurred_at,
  odometer: row.odometer,
  cost: numberOf(row.cost),
  title: row.title,
  place: row.place,
  note: row.note,
  source: row.source,
  volumeMl: row.volume_ml,
  grade: row.grade,
  fullTank: row.full_tank,
  missedPrevious: row.missed_previous,
  onboardConsumption: numberOf(row.onboard_consumption),
  tireAction: row.tire_action,
  season: row.season,
  category: row.category,
  items,
});

const columns = (userId: string, fields: EntryFields) => ({
  user_id: userId,
  car_id: fields.carId,
  type: fields.type,
  occurred_at: fields.at,
  odometer: fields.odometer,
  cost: fields.cost,
  title: fields.title,
  place: fields.place,
  note: fields.note,
  source: fields.source,
  volume_ml: fields.volumeMl,
  grade: fields.grade,
  full_tank: fields.fullTank,
  missed_previous: fields.missedPrevious,
  onboard_consumption: fields.onboardConsumption,
  tire_action: fields.tireAction,
  season: fields.season,
  category: fields.category,
});

const chunks = <Value>(values: readonly Value[]): Value[][] =>
  Array.from({ length: Math.ceil(values.length / CHUNK) }, (_, index) =>
    values.slice(index * CHUNK, (index + 1) * CHUNK),
  );

export function createEntryStore(db: Kysely<CarDb>) {
  const filtered = (userId: string, filter: EntryFilter) => {
    let query = db.selectFrom("entry").where("entry.user_id", "=", userId);
    if (filter.carId) query = query.where("car_id", "=", filter.carId);
    if (filter.type) query = query.where("type", "=", filter.type);
    if (filter.from) query = query.where("occurred_at", ">=", filter.from);
    if (filter.to) query = query.where("occurred_at", "<", filter.to);
    if (filter.ids) {
      query = query.where("id", "in", filter.ids.length > 0 ? [...filter.ids] : [null]);
    }
    if (filter.query) {
      const pattern = likePattern(filter.query);
      query = query.where((eb) =>
        eb.or([
          eb("title", "ilike", pattern),
          eb("place", "ilike", pattern),
          eb("note", "ilike", pattern),
          eb.exists(
            eb
              .selectFrom("entry_item")
              .select("entry_item.id")
              .whereRef("entry_item.entry_id", "=", "entry.id")
              .where("entry_item.name", "ilike", pattern),
          ),
        ]),
      );
    }
    return query;
  };

  const itemsOf = async (userId: string, ids: readonly string[]): Promise<Map<string, Item[]>> => {
    const found = new Map<string, Item[]>();
    for (const part of chunks(ids)) {
      const rows = await db
        .selectFrom("entry_item")
        .selectAll()
        .where("user_id", "=", userId)
        .where("entry_id", "in", part)
        .orderBy("position")
        .execute();
      for (const row of rows) {
        const items = found.get(row.entry_id) ?? [];
        found.set(row.entry_id, items);
        items.push({
          kind: row.kind,
          name: row.name,
          quantity: Number(row.quantity),
          unitPrice: numberOf(row.unit_price),
        });
      }
    }
    return found;
  };

  const withItems = async (userId: string, rows: Selectable<EntryTable>[]): Promise<Entry[]> => {
    const items = await itemsOf(
      userId,
      rows.map((row) => row.id),
    );
    return rows.map((row) => entryOf(row, items.get(row.id) ?? []));
  };

  const writeItems = async (
    userId: string,
    entryId: string,
    items: readonly Item[],
  ): Promise<void> => {
    if (items.length === 0) return;
    const values = items.map((item, position) => ({
      user_id: userId,
      entry_id: entryId,
      kind: item.kind,
      name: item.name,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      position,
    }));
    await db.insertInto("entry_item").values(values).execute();
  };

  return {
    /** the newest first */
    list: async (userId: string, filter: EntryFilter, limit?: number): Promise<Entry[]> => {
      let query = filtered(userId, filter)
        .selectAll()
        .orderBy("occurred_at", "desc")
        .orderBy("id", "desc");
      if (limit !== undefined) query = query.limit(limit);
      return withItems(userId, await query.execute());
    },
    /** the whole journal of a car, the oldest first */
    journal: async (userId: string, carId: string): Promise<Entry[]> =>
      withItems(
        userId,
        await filtered(userId, { carId })
          .selectAll()
          .orderBy("occurred_at")
          .orderBy("odometer")
          .orderBy("id")
          .execute(),
      ),
    totals: async (
      userId: string,
      filter: EntryFilter,
    ): Promise<{ count: number; cost: number }> => {
      const row = await filtered(userId, filter)
        .select((eb) => [eb.fn.countAll().as("count"), eb.fn.sum("cost").as("cost")])
        .executeTakeFirstOrThrow();
      return { count: Number(row.count), cost: Number(row.cost ?? 0) };
    },
    /** when and how much, for the sums of a filtered journal */
    costs: async (
      userId: string,
      filter: EntryFilter,
    ): Promise<{ at: Date; cost: number | null }[]> => {
      const rows = await filtered(userId, filter).select(["occurred_at", "cost"]).execute();
      return rows.map((row) => ({ at: row.occurred_at, cost: numberOf(row.cost) }));
    },
    byId: async (userId: string, id: string): Promise<Entry | null> => {
      const rows = await filtered(userId, { ids: [id] })
        .selectAll()
        .execute();
      return (await withItems(userId, rows))[0] ?? null;
    },
    insert: async (
      userId: string,
      fields: EntryFields,
      items: readonly Item[],
      /** the policy this record is the payment of */
      policyId?: string,
    ): Promise<string> => {
      const row = await db
        .insertInto("entry")
        .values({ ...columns(userId, fields), ...(policyId && { policy_id: policyId }) })
        .returning("id")
        .executeTakeFirstOrThrow();
      await writeItems(userId, row.id, items);
      return row.id;
    },
    paymentOf: async (userId: string, policyId: string): Promise<Entry | null> => {
      const rows = await filtered(userId, {})
        .selectAll()
        .where("policy_id", "=", policyId)
        .execute();
      return (await withItems(userId, rows))[0] ?? null;
    },
    update: async (userId: string, entry: Entry): Promise<void> => {
      const row = await db
        .updateTable("entry")
        .set({ ...columns(userId, entry), updated_at: new Date() })
        .where("user_id", "=", userId)
        .where("id", "=", entry.id)
        .executeTakeFirst();
      // "Undo" of a change may come after the record was deleted
      if (row.numUpdatedRows === 0n) return;
      await db
        .deleteFrom("entry_item")
        .where("user_id", "=", userId)
        .where("entry_id", "=", entry.id)
        .execute();
      await writeItems(userId, entry.id, entry.items);
    },
    remove: async (userId: string, id: string): Promise<void> => {
      await db.deleteFrom("entry").where("user_id", "=", userId).where("id", "=", id).execute();
    },
    /** the last odometer of the car, or the last before a moment, leaving one record out */
    odometerBefore: async (
      userId: string,
      carId: string,
      before?: Date,
      except?: string,
    ): Promise<number | null> => {
      let query = filtered(userId, { carId, to: before }).where("odometer", "is not", null);
      if (except) query = query.where("id", "!=", except);
      const row = await query
        .select("odometer")
        .orderBy("occurred_at", "desc")
        .orderBy("odometer", "desc")
        .limit(1)
        .executeTakeFirst();
      return row?.odometer ?? null;
    },
    odometerAfter: async (
      userId: string,
      carId: string,
      after: Date,
      except?: string,
    ): Promise<number | null> => {
      let query = filtered(userId, { carId })
        .where("odometer", "is not", null)
        .where("occurred_at", ">", after);
      if (except) query = query.where("id", "!=", except);
      const row = await query
        .select("odometer")
        .orderBy("occurred_at")
        .orderBy("odometer")
        .limit(1)
        .executeTakeFirst();
      return row?.odometer ?? null;
    },
  };
}
