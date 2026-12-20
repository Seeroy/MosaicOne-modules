import type { Kysely } from "kysely";
import type { Usage, UsageDay } from "../../domain/model.ts";
import { type Range, rangeOf } from "../../shared/days.ts";
import type { Item, Report } from "../../shared/input.ts";
import type { Device, Source } from "../../shared/kinds.ts";
import { looksLikeSite, nameKey } from "../../shared/names.ts";
import type { ScreenTimeDb } from "../db.ts";

/** `merge` adds and overwrites the rows given, `replace` leaves the day with exactly them */
export type WriteMode = "merge" | "replace";

export interface DayRecord {
  date: string;
  device: Device;
  totalMinutes: number | null;
  source: Source;
  items: Item[];
}

const rowOf = (userId: string, date: string, device: Device, item: Item) => ({
  user_id: userId,
  date,
  device,
  kind: item.kind ?? (looksLikeSite(item.name) ? ("site" as const) : ("app" as const)),
  name: item.name,
  key: nameKey(item.name),
  minutes: item.minutes,
});

export function createUsageStore(db: Kysely<ScreenTimeDb>) {
  const days = async (userId: string, range: Range): Promise<UsageDay[]> => {
    const rows = await db
      .selectFrom("usage_day")
      .selectAll()
      .where("user_id", "=", userId)
      .where("date", ">=", range.from)
      .where("date", "<", range.to)
      .orderBy("date")
      .orderBy("device")
      .execute();
    return rows.map((row) => ({
      date: row.date,
      device: row.device,
      totalMinutes: row.total_minutes,
      source: row.source,
    }));
  };

  const items = (userId: string, range: Range): Promise<Usage[]> =>
    db
      .selectFrom("usage")
      .select(["date", "device", "kind", "name", "key", "minutes"])
      .where("user_id", "=", userId)
      .where("date", ">=", range.from)
      .where("date", "<", range.to)
      .orderBy("date")
      .orderBy("minutes", "desc")
      .orderBy("key")
      .execute();

  const record = async (
    userId: string,
    date: string,
    device: Device,
  ): Promise<DayRecord | null> => {
    const range = rangeOf("day", date);
    const day = (await days(userId, range)).find((found) => found.device === device);
    if (!day) return null;
    const listed = await items(userId, range);
    return {
      ...day,
      items: listed
        .filter((item) => item.device === device)
        .map(({ name, kind, minutes }) => ({ name, kind, minutes })),
    };
  };

  const remove = async (userId: string, date: string, device: Device): Promise<void> => {
    await db
      .deleteFrom("usage_day")
      .where("user_id", "=", userId)
      .where("date", "=", date)
      .where("device", "=", device)
      .execute();
  };

  const write = async (
    userId: string,
    report: Report,
    source: Source,
    mode: WriteMode,
  ): Promise<void> => {
    const { date, device } = report;
    if (mode === "replace") await remove(userId, date, device);
    // a merge keeps the total the day had when the new figures name none
    const total = report.totalMinutes ?? null;
    await db
      .insertInto("usage_day")
      .values({ user_id: userId, date, device, total_minutes: total, source })
      .onConflict((conflict) =>
        conflict.columns(["user_id", "date", "device"]).doUpdateSet({
          source,
          updated_at: new Date(),
          ...(total !== null && { total_minutes: total }),
        }),
      )
      .execute();
    // the last of two rows of one name wins, one statement cannot update a row twice
    const rows = new Map(
      report.items.map((item) => {
        const row = rowOf(userId, date, device, item);
        return [`${row.kind} ${row.key}`, row];
      }),
    );
    if (rows.size === 0) return;
    await db
      .insertInto("usage")
      .values([...rows.values()])
      .onConflict((conflict) =>
        conflict.columns(["user_id", "date", "device", "kind", "key"]).doUpdateSet((eb) => ({
          minutes: eb.ref("excluded.minutes"),
          name: eb.ref("excluded.name"),
        })),
      )
      .execute();
  };

  return {
    days,
    items,
    record,
    remove,
    write,

    async removeItem(userId: string, date: string, device: Device, key: string): Promise<void> {
      await db
        .deleteFrom("usage")
        .where("user_id", "=", userId)
        .where("date", "=", date)
        .where("device", "=", device)
        .where("key", "=", key)
        .execute();
    },

    /** the newest day with figures, not after `until` */
    async latest(userId: string, until: string): Promise<string | null> {
      const row = await db
        .selectFrom("usage_day")
        .select("date")
        .where("user_id", "=", userId)
        .where("date", "<=", until)
        .orderBy("date", "desc")
        .limit(1)
        .executeTakeFirst();
      return row?.date ?? null;
    },
  };
}
