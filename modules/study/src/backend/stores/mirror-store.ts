import type { Kysely, Selectable } from "kysely";
import type { KeptRule, Mirror } from "../../domain/mirror.ts";
import type { StudyDb } from "../db.ts";

const mirrorOfRow = (row: Selectable<StudyDb["task_mirror"]>): Mirror => ({
  itemId: row.item_id,
  kind: row.kind,
  taskId: row.task_id,
  title: row.title,
  dueOn: row.due_on,
  done: row.done,
  rule: row.kept_rule,
});

const columnsOf = (mirror: Mirror) => ({
  kind: mirror.kind,
  task_id: mirror.taskId,
  title: mirror.title,
  due_on: mirror.dueOn,
  done: mirror.done,
  kept_rule: mirror.rule === null ? null : JSON.stringify(mirror.rule satisfies KeptRule),
});

export function createMirrorStore(db: Kysely<StudyDb>) {
  const own = (userId: string) =>
    db.selectFrom("task_mirror").selectAll().where("user_id", "=", userId);

  return {
    async list(userId: string): Promise<Mirror[]> {
      return (await own(userId).execute()).map(mirrorOfRow);
    },

    async get(userId: string, itemId: string): Promise<Mirror | null> {
      const row = await own(userId).where("item_id", "=", itemId).executeTakeFirst();
      return row ? mirrorOfRow(row) : null;
    },

    async put(userId: string, mirror: Mirror): Promise<void> {
      await db
        .insertInto("task_mirror")
        .values({ user_id: userId, item_id: mirror.itemId, ...columnsOf(mirror) })
        .onConflict((conflict) =>
          conflict.columns(["user_id", "item_id"]).doUpdateSet(columnsOf(mirror)),
        )
        .execute();
    },

    async remove(userId: string, itemId: string): Promise<void> {
      await db
        .deleteFrom("task_mirror")
        .where("user_id", "=", userId)
        .where("item_id", "=", itemId)
        .execute();
    },
  };
}
