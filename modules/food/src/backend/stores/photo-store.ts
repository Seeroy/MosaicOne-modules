import { uuidsOf } from "@mosaic/sdk";
import type { Kysely, Selectable } from "kysely";
import { z } from "zod";
import type { ErrorCode } from "../../shared/errors.ts";
import { type Item, ItemSchema } from "../../shared/input.ts";
import type { ImageType, MealKind, PhotoStatus } from "../../shared/kinds.ts";
import { STALE_READING_MS } from "../../shared/limits.ts";
import type { FoodDb } from "../db.ts";

export interface Picture {
  mime: ImageType;
  data: Uint8Array;
}

export interface Photo {
  id: string;
  status: PhotoStatus;
  date: string;
  time: string | null;
  kind: MealKind;
  hint: string;
  error: string | null;
  items: Item[];
  updatedAt: Date;
}

export type PhotoMeal = Pick<Photo, "date" | "time" | "kind" | "hint">;

const photoOf = (row: Selectable<FoodDb["photo"]>): Photo => ({
  id: row.id,
  status: row.status,
  date: row.date,
  time: row.time,
  kind: row.kind,
  hint: row.hint,
  error: row.error,
  items: z
    .array(ItemSchema)
    .catch([])
    .parse(row.items ?? []),
  updatedAt: row.updated_at,
});

/** a reading that stopped half way: the process that ran it is gone */
export const isStale = (photo: Photo, now: Date): boolean =>
  (photo.status === "queued" || photo.status === "reading") &&
  now.getTime() - photo.updatedAt.getTime() > STALE_READING_MS;

export function createPhotoStore(db: Kysely<FoodDb>) {
  const owned = (userId: string) =>
    db.selectFrom("photo").selectAll().where("user_id", "=", userId);

  return {
    async list(userId: string): Promise<Photo[]> {
      const rows = await owned(userId).orderBy("created_at", "desc").execute();
      return rows.map(photoOf);
    },

    async find(userId: string, id: string): Promise<Photo | null> {
      if (uuidsOf([id]).length === 0) return null;
      const row = await owned(userId).where("id", "=", id).executeTakeFirst();
      return row ? photoOf(row) : null;
    },

    async add(
      userId: string,
      meal: PhotoMeal,
      pictures: readonly Picture[],
      now: Date,
    ): Promise<string> {
      const { id } = await db
        .insertInto("photo")
        .values({
          user_id: userId,
          status: "queued",
          ...meal,
          error: null,
          items: null,
          created_at: now,
          updated_at: now,
        })
        .returning("id")
        .executeTakeFirstOrThrow();
      await db
        .insertInto("photo_image")
        .values(pictures.map((picture, position) => ({ photo_id: id, position, ...picture })))
        .execute();
      return id;
    },

    async pictures(id: string): Promise<Picture[]> {
      const rows = await db
        .selectFrom("photo_image")
        .select(["mime", "data"])
        .where("photo_id", "=", id)
        .orderBy("position")
        .execute();
      return rows.map((row) => ({ mime: row.mime, data: new Uint8Array(row.data) }));
    },

    /** takes a queued one for reading, a second delivery of the same event finds nothing */
    async claim(userId: string, id: string, now: Date): Promise<Photo | null> {
      const row = await db
        .updateTable("photo")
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
      return row ? photoOf(row) : null;
    },

    async read(userId: string, id: string, items: readonly Item[], now: Date): Promise<void> {
      await db
        .updateTable("photo")
        .set({ status: "ready", error: null, items: JSON.stringify(items), updated_at: now })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
      await db.deleteFrom("photo_image").where("photo_id", "=", id).execute();
    },

    /** a slow reading that gave up must not spoil what a retry has read meanwhile */
    async fail(userId: string, id: string, code: ErrorCode, now: Date): Promise<void> {
      await db
        .updateTable("photo")
        .set({ status: "failed", error: code, updated_at: now })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .where("status", "=", "reading")
        .execute();
    },

    async requeue(userId: string, id: string, now: Date): Promise<void> {
      await db
        .updateTable("photo")
        .set({ status: "queued", error: null, updated_at: now })
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .execute();
    },

    async remove(userId: string, id: string): Promise<boolean> {
      if (uuidsOf([id]).length === 0) return false;
      const result = await db
        .deleteFrom("photo")
        .where("user_id", "=", userId)
        .where("id", "=", id)
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
