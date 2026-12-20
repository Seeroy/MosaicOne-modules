import type { JsonValue, ModuleCtx, OwnerContext } from "@mosaic/sdk";
import { z } from "zod";

/** how many calls of a tool can still be taken back */
const KEPT = 10;

const Calls = z.array(z.object({ input: z.string(), done: z.json() })).catch([]);
const Locale = z.string().catch("ru");

/** What the module remembers between calls: how to take a write back, and the owner's language */
export function createMemory(ctx: Pick<ModuleCtx, "kv">) {
  const callsOf = async (userId: string, tool: string) =>
    Calls.parse(await ctx.kv.get(userId, `undo:${tool}`));

  return {
    /** undo gets only the input of the call, so what the call did is found by it */
    keep: async (userId: string, tool: string, input: object, done: JsonValue): Promise<void> => {
      const call = { input: JSON.stringify(input), done };
      const calls = [...(await callsOf(userId, tool)), call];
      await ctx.kv.set(userId, `undo:${tool}`, calls.slice(-KEPT));
    },
    /** reads a remembered call once; null when there is none or it has another shape */
    take: async <Schema extends z.ZodType>(
      userId: string,
      tool: string,
      input: object,
      schema: Schema,
    ): Promise<z.output<Schema> | null> => {
      const calls = await callsOf(userId, tool);
      const text = JSON.stringify(input);
      const index = calls.findLastIndex((call) => call.input === text);
      const parsed = schema.safeParse(calls[index]?.done);
      if (!parsed.success) return null;
      await ctx.kv.set(userId, `undo:${tool}`, calls.toSpliced(index, 1));
      return parsed.data;
    },
    // an event of another module carries no language, so the last one a write came with is kept
    noteLocale: ({ userId, locale }: OwnerContext): Promise<void> =>
      ctx.kv.set(userId, "locale", locale),
    locale: async (userId: string): Promise<string> =>
      Locale.parse(await ctx.kv.get(userId, "locale")),
  };
}

export type Memory = ReturnType<typeof createMemory>;
