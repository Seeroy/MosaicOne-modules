import type { HttpRoute, OwnerContext } from "@mosaic/sdk";
import type { z } from "zod";

/** a form route: it writes at once and tells that the garage changed */
export type Write = <Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  run: (input: z.output<Schema>, owner: OwnerContext) => Promise<{ id: string }>,
) => HttpRoute;
