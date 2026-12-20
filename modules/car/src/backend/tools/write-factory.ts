import {
  callLine,
  defineTool,
  type ToolDefinition,
  type ToolLabel,
  type ToolRunContext,
} from "@mosaic/sdk";
import type { z } from "zod";
import { changed } from "../actions/changed.ts";
import { rememberOwner } from "../actions/owner.ts";
import type { Services } from "../services.ts";
import { undoable } from "./undoable.ts";

interface Write<Input extends z.ZodType, Done> {
  name: string;
  label: ToolLabel;
  description: string;
  input: Input;
  snapshot: z.ZodType<Done>;
  /** the words after the label on the line about this call */
  about?: (input: z.output<Input>, ctx: ToolRunContext) => Promise<string>;
  run: (input: z.output<Input>, ctx: ToolRunContext) => Promise<Done>;
  back: (done: Done, ctx: ToolRunContext) => Promise<void>;
  answer: (done: Done, ctx: ToolRunContext) => Promise<unknown>;
}

/** a write that runs at once and keeps what "Undo" needs */
export const writeFactory =
  (services: Services) =>
  <Input extends z.ZodType, Done>(spec: Write<Input, Done>): ToolDefinition => {
    const { about } = spec;
    return defineTool({
      name: spec.name,
      label: spec.label,
      description: `${spec.description}. Can be undone`,
      kind: "write",
      reversible: true,
      input: spec.input,
      ...(about && {
        summary: async ({ input, ctx }: { input: z.output<Input>; ctx: ToolRunContext }) =>
          callLine(spec.label, ctx.locale, await about(input, ctx)),
      }),
      ...undoable(services, spec.name, spec.snapshot, {
        run: async (input: z.output<Input>, ctx) => {
          await rememberOwner(services, ctx);
          const done = await spec.run(input, ctx);
          await changed(services, ctx.userId, spec.name);
          return done;
        },
        back: async (done, ctx) => {
          await rememberOwner(services, ctx);
          await spec.back(done, ctx);
          await changed(services, ctx.userId, spec.name);
        },
        answer: spec.answer,
      }),
    });
  };
