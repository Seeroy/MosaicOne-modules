import type { Kysely, Selectable } from "kysely";
import { z } from "zod";
import type { ErrorCode } from "../../shared/errors.ts";
import { type NightFields, NightFieldsSchema } from "../../shared/input.ts";
import type { ImageType, ScreenshotStatus } from "../../shared/kinds.ts";
import { STALE_READING_MS } from "../../shared/limits.ts";
import type { SleepDb } from "../db.ts";

export interface Picture {
  mime: ImageType;
  data: Uint8Array;
}

export interface Screenshot {
  id: string;
  status: ScreenshotStatus;
  date: string;
  error: string | null;
  nights: NightFields[];
  createdAt: Date;
  updatedAt: Date;
}

const screenshotOfRow = (row: Selectable<SleepDb["screenshot"]>): Screenshot => ({
  id: row.id,
  status: row.status,
  date: row.date,
  error: row.error,
  nights: z
    .array(NightFieldsSchema)
    .catch([])
    .parse(row.nights ?? []),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

/** a reading that stopped half way: the process that ran it is gone */
export const isStale = (shot: Screenshot, now: Date): boolean =>
  (shot.status === "queued" || shot.status === "reading") &&
  now.getTime() - shot.updatedAt.getTime() > STALE_READING_MS;

export function createScreenshotStore(db: Kysely<SleepDb>) {
  const owned = (userId: string, id: string) =>
    db.selectFrom("screenshot").selectAll().where("user_id", "=", userId).where("id", "=", id);

  return {
    async list(userId: string): Promise<Screenshot[]> {
      const rows = await db
        .selectFrom("screenshot")
        .selectAll()
        .where("user_id", "=", userId)
        .orderBy("created_at", "desc")
        .execute();
      return rows.map(screenshotOfRow);
    },

    async find(userId: string, id: string): Promise<Screenshot | null> {
      const row = await owned(userId, id).executeTakeFirst();
      return row ? screenshotOfRow(row) : null;
    },

    async add(
      userId: string,
      fields: { date: string; now: Date },
      pictures: readonly Picture[],
    ): Promise<string> {
      const { id } = await db
        .insertInto("screenshot")
        .values({
          user_id: userId,
          status: "queued",
          date: fields.date,
          error: null,
          nights: null,
          created_at: fields.now,
          updated_at: fields.now,
        })
        .returning("id")
        .executeTakeFirstOrThrow();
      await db
        .insertInto("screenshot_image")
        .values(pictures.map((picture, position) => ({ screenshot_id: id, position, ...picture })))
        .execute();
      return id;
    },

    async pictures(id: string): Promise<Picture[]> {
      const rows = await db
        .selectFrom("screenshot_image")
        .select(["mime", "data"])
        .where("screenshot_id", "=", id)
        .orderBy("position")
        .execute();
      return rows.map((row) => ({ mime: row.mime, data: new Uint8Array(row.data) }));
    },

    /** takes a queued one for reading, a second delivery of the same event finds nothing */
    async claim(userId: string, id: string, now: Date): Promise<Screenshot | null> {
      const row = await db
        .updateTable("screenshot")
        .set({ status: "reading", error: null, updated_at: now })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .where((eb) =>
          eb.or([
            eb("status", "=", "queued"),
            eb.and([
              eb("status", "=", "reading"),
              eb("updated_at", "<", new Date(now.getTime() - STALE_READING_MS)),
            ]),
          ]),
        )
        .returningAll()
        .executeTakeFirst();
      return row ? screenshotOfRow(row) : null;
    },

    async read(
      userId: string,
      id: string,
      nights: readonly NightFields[],
      now: Date,
    ): Promise<void> {
      await db
        .updateTable("screenshot")
        .set({ status: "ready", error: null, nights: JSON.stringify(nights), updated_at: now })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
      await db.deleteFrom("screenshot_image").where("screenshot_id", "=", id).execute();
    },

    /** only what is being read can fail, a late answer does not spoil a reading that came through */
    async fail(userId: string, id: string, code: ErrorCode, now: Date): Promise<void> {
      await db
        .updateTable("screenshot")
        .set({ status: "failed", error: code, updated_at: now })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .where("status", "=", "reading")
        .execute();
    },

    async requeue(userId: string, id: string, now: Date): Promise<void> {
      await db
        .updateTable("screenshot")
        .set({ status: "queued", error: null, updated_at: now })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async remove(userId: string, id: string): Promise<boolean> {
      const result = await db
        .deleteFrom("screenshot")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
