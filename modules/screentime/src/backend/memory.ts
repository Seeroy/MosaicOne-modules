import type { JsonValue } from "@mosaic/sdk";
import { z } from "zod";
import type { Hub } from "./hub.ts";

/** how many runs of the same call can still be taken back */
const KEPT = 5;

const keyOf = async (tool: string, input: unknown): Promise<string> => {
  const bytes = new TextEncoder().encode(JSON.stringify(input));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return `undo:${tool}:${Buffer.from(digest).toString("hex").slice(0, 32)}`;
};

const stackOf = (value: JsonValue | null): JsonValue[] => (Array.isArray(value) ? value : []);

/** what a run of a reversible tool did, found again by the same input, which is all "Undo" gets */
export function createMemory(hub: Hub) {
  return {
    async keep(userId: string, tool: string, input: unknown, done: unknown): Promise<void> {
      const key = await keyOf(tool, input);
      const stack = stackOf(await hub.kv.get(userId, key));
      const stored = z.json().parse(JSON.parse(JSON.stringify(done)));
      await hub.kv.set(userId, key, [...stack, stored].slice(-KEPT));
    },

    async take<Schema extends z.ZodType>(
      userId: string,
      tool: string,
      input: unknown,
      schema: Schema,
    ): Promise<z.output<Schema> | null> {
      const key = await keyOf(tool, input);
      const stack = stackOf(await hub.kv.get(userId, key));
      const last = stack.at(-1);
      if (last === undefined) return null;
      if (stack.length === 1) await hub.kv.delete(userId, key);
      else await hub.kv.set(userId, key, stack.slice(0, -1));
      return schema.parse(last);
    },
  };
}
