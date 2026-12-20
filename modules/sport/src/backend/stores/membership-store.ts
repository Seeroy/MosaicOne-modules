import type { Kysely, Selectable } from "kysely";
import type { Freeze, Membership } from "../../domain/gym/model.ts";
import type { SportDb } from "../db.ts";

export type MembershipRecord = Omit<Membership, "id" | "freezes">;

const membershipOfRow = (
  row: Selectable<SportDb["membership"]>,
  freezes: Freeze[],
): Membership => ({
  id: row.id,
  club: row.club,
  kind: row.kind,
  visitsTotal: row.visits_total,
  usedBefore: row.used_before,
  startsOn: row.starts_on,
  endsOn: row.ends_on,
  note: row.note,
  freezes,
});

const columnsOf = (record: MembershipRecord) => ({
  club: record.club,
  kind: record.kind,
  visits_total: record.visitsTotal,
  used_before: record.usedBefore,
  starts_on: record.startsOn,
  ends_on: record.endsOn,
  note: record.note,
});

export function createMembershipStore(db: Kysely<SportDb>) {
  const read = async (userId: string, id?: string): Promise<Membership[]> => {
    let query = db.selectFrom("membership").selectAll().where("user_id", "=", userId);
    if (id) query = query.where("id", "=", id);
    const rows = await query.orderBy("starts_on", "desc").orderBy("id", "desc").execute();
    if (rows.length === 0) return [];
    const frozen = await db
      .selectFrom("membership_freeze")
      .selectAll()
      .where("user_id", "=", userId)
      .orderBy("from_day")
      .execute();
    const byMembership = Map.groupBy(frozen, (row) => row.membership_id);
    return rows.map((row) =>
      membershipOfRow(
        row,
        (byMembership.get(row.id) ?? []).map((freeze) => ({
          id: freeze.id,
          from: freeze.from_day,
          until: freeze.until_day,
        })),
      ),
    );
  };

  return {
    /** the newest start first */
    list: (userId: string): Promise<Membership[]> => read(userId),

    async get(userId: string, id: string): Promise<Membership | null> {
      return (await read(userId, id))[0] ?? null;
    },

    async insert(userId: string, record: MembershipRecord): Promise<string> {
      const row = await db
        .insertInto("membership")
        .values({ user_id: userId, ...columnsOf(record) })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async update(userId: string, id: string, record: MembershipRecord): Promise<void> {
      await db
        .updateTable("membership")
        .set(columnsOf(record))
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async remove(userId: string, id: string): Promise<boolean> {
      const result = await db
        .deleteFrom("membership")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },

    /** puts the freezes of a membership exactly as given, two writes the caller keeps together */
    async setFreezes(userId: string, id: string, freezes: readonly Freeze[]): Promise<void> {
      await db
        .deleteFrom("membership_freeze")
        .where("user_id", "=", userId)
        .where("membership_id", "=", id)
        .execute();
      if (freezes.length === 0) return;
      await db
        .insertInto("membership_freeze")
        .values(
          freezes.map((freeze) => ({
            id: freeze.id,
            user_id: userId,
            membership_id: id,
            from_day: freeze.from,
            until_day: freeze.until,
          })),
        )
        .execute();
    },
  };
}
