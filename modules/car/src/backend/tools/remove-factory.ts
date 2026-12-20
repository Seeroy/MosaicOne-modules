import { defineTool, type ToolDefinition, type ToolLabel, type ToolRunContext } from "@mosaic/sdk";
import type { z } from "zod";
import { changed } from "../actions/changed.ts";
import { rememberOwner } from "../actions/owner.ts";
import type { Services } from "../services.ts";

/** a deletion for good, which the owner confirms after reading what goes */
export const removeFactory =
  (services: Services) =>
  <Input extends z.ZodType>(
    name: string,
    label: ToolLabel,
    description: string,
    input: Input,
    describe: (input: z.output<Input>, ctx: ToolRunContext) => Promise<string>,
    run: (input: z.output<Input>, ctx: ToolRunContext) => Promise<void>,
  ): ToolDefinition =>
    defineTool({
      name,
      label,
      description,
      kind: "destructive",
      input,
      preview: async ({ input: given, ctx }) => ({
        kind: "summary",
        text: await describe(given, ctx),
      }),
      run: async ({ input: given, ctx }) => {
        await rememberOwner(services, ctx);
        await run(given, ctx);
        await changed(services, ctx.userId, name);
        return { removed: true };
      },
    });
