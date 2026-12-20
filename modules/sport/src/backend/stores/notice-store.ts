import type { Kysely } from "kysely";
import type { NoticeKind } from "../../domain/gym/notices.ts";
import type { SportDb } from "../db.ts";

export interface Notice {
  membershipId: string;
  kind: NoticeKind;
  key: string;
  at: string;
  reminderId: string | null;
  sent: boolean;
}

export function createNoticeStore(db: Kysely<SportDb>) {
  return {
    async list(userId: string): Promise<Notice[]> {
      const rows = await db
        .selectFrom("notice")
        .selectAll()
        .where("user_id", "=", userId)
        .execute();
      return rows.map((row) => ({
        membershipId: row.membership_id,
        kind: row.kind,
        key: row.key,
        at: row.at,
        reminderId: row.reminder_id,
        sent: row.sent,
      }));
    },

    async put(userId: string, notice: Notice): Promise<void> {
      const columns = {
        key: notice.key,
        at: notice.at,
        reminder_id: notice.reminderId,
        sent: notice.sent,
      };
      await db
        .insertInto("notice")
        .values({
          user_id: userId,
          membership_id: notice.membershipId,
          kind: notice.kind,
          ...columns,
        })
        .onConflict((conflict) => conflict.columns(["membership_id", "kind"]).doUpdateSet(columns))
        .execute();
    },

    async remove(userId: string, membershipId: string, kind: NoticeKind): Promise<void> {
      await db
        .deleteFrom("notice")
        .where("user_id", "=", userId)
        .where("membership_id", "=", membershipId)
        .where("kind", "=", kind)
        .execute();
    },
  };
}
