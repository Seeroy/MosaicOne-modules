import type { JsonValue } from "@mosaic/sdk";
import { z } from "zod";

const Ref = z.object({ module: z.string(), entity: z.string(), id: z.string() });
const Args = z.object({
  ref: Ref.optional(),
  refs: z.array(Ref).optional(),
  title: z.string().optional(),
  dueOn: z.string().nullable().optional(),
  done: z.boolean().optional(),
});

export interface FakeTask {
  id: string;
  ref: z.output<typeof Ref>;
  title: string;
  dueOn: string | null;
  done: boolean;
  focusMinutes: number;
}

/** what the exports of the module "tasks" do, kept in memory */
export function fakeTasks() {
  const rows = new Map<string, FakeTask[]>();
  const of = (userId: string): FakeTask[] => {
    const own = rows.get(userId) ?? [];
    rows.set(userId, own);
    return own;
  };

  const fake = {
    absent: false,
    writes: 0,
    of,
    /** the owner deletes a task in "tasks" */
    drop(userId: string, id: string): void {
      const own = of(userId);
      own.splice(
        own.findIndex((task) => task.id === id),
        1,
      );
    },
    call(userId: string, fn: string, raw: unknown): JsonValue {
      const args = Args.parse(raw);
      const own = of(userId);
      const at = own.findIndex((task) => task.ref.id === args.ref?.id);
      if (fn === "listFor") {
        const wanted = args.refs && new Set(args.refs.map((ref) => ref.id));
        const tasks = own.filter((task) => !wanted || wanted.has(task.ref.id));
        return {
          owner: { timeZone: "Europe/Moscow", locale: "ru" },
          tasks: tasks.map((task) => ({ ...task, ref: { ...task.ref } })),
        };
      }
      const found = own[at];
      if (fn === "createFor") {
        if (found) return { id: found.id, created: false };
        if (!args.ref || args.title === undefined) throw new Error("a task needs a ref and title");
        const id = crypto.randomUUID();
        const task = { id, ref: args.ref, title: args.title, dueOn: args.dueOn ?? null };
        own.push({ ...task, done: false, focusMinutes: 0 });
        fake.writes += 1;
        return { id, created: true };
      }
      if (!found) return fn === "removeFor" ? { removed: false } : { found: false };
      fake.writes += 1;
      if (fn === "removeFor") {
        own.splice(at, 1);
        return { removed: true };
      }
      if (args.title !== undefined) found.title = args.title;
      if (args.dueOn !== undefined) found.dueOn = args.dueOn;
      if (args.done !== undefined) found.done = args.done;
      return { found: true };
    },
  };
  return fake;
}
