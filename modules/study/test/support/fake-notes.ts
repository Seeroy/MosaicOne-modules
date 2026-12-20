import type { JsonValue } from "@mosaic/sdk";
import { z } from "zod";

const Args = z.object({
  ref: z.object({ id: z.string() }),
  title: z.string().optional(),
  id: z.string().optional(),
});

/** what the exports of the module "notes" do, kept in memory */
export function fakeNotes() {
  const rows: Array<{ userId: string; about: string; id: string; title: string }> = [];
  return {
    absent: false,
    rows,
    call(userId: string, fn: string, raw: unknown): JsonValue {
      const args = Args.parse(raw);
      const own = rows.filter((note) => note.userId === userId && note.about === args.ref.id);
      if (fn === "listFor")
        return { notes: own.map(({ id, title }) => ({ id, title, archived: false })) };
      if (fn === "createFor") {
        const title = args.title ?? "";
        const found = own.find((note) => note.title === title);
        if (found) return { id: found.id, created: false };
        const id = crypto.randomUUID();
        rows.push({ userId, about: args.ref.id, id, title });
        return { id, created: true };
      }
      const at = rows.findIndex((note) => note.id === args.id && note.userId === userId);
      if (at >= 0) rows.splice(at, 1);
      return { removed: at >= 0 };
    },
  };
}
