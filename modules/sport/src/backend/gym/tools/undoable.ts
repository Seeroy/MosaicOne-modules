import type { ToolRunContext } from "@mosaic/sdk";
import type { z } from "zod";
import type { Services } from "../../services.ts";

/** the two halves of a reversible tool: what a run did is kept, "Undo" hands it back */
export function undoable<Input, Done, Schema extends z.ZodType<Done>>(
  services: Services,
  tool: string,
  snapshot: Schema,
  steps: {
    run: (input: Input, ctx: ToolRunContext) => Promise<Done>;
    back: (done: Done, ctx: ToolRunContext) => Promise<void>;
    answer: (done: Done, ctx: ToolRunContext) => Promise<unknown>;
  },
) {
  return {
    run: async ({ input, ctx }: { input: Input; ctx: ToolRunContext }) => {
      const done = await steps.run(input, ctx);
      await services.memory.keep(ctx.userId, tool, input, done);
      return steps.answer(done, ctx);
    },
    undo: async ({ input, ctx }: { input: Input; ctx: ToolRunContext }) => {
      const done = await services.memory.take(ctx.userId, tool, input, snapshot);
      if (done === null) return { restored: false };
      await steps.back(done, ctx);
      return { restored: true };
    },
  };
}
