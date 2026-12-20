import { type AiCallImage, aiErrorCode } from "@mosaic/sdk";
import type { z } from "zod";
import type { Services } from "../services.ts";

export type ModelAnswer<Result> =
  | { status: "read"; value: Result }
  /** no model, no limit left or a failing provider */
  | { status: "unavailable" }
  | { status: "unreadable" };

function jsonIn(text: string): unknown {
  const found = /\{[\s\S]*\}/.exec(text);
  if (!found) return null;
  try {
    const value: unknown = JSON.parse(found[0]);
    return value;
  } catch (error: unknown) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

/** asks the owner's model for JSON of a shape; the package works without an answer */
export async function askModel<Schema extends z.ZodType>(
  services: Services,
  request: {
    userId: string;
    role: "fast" | "vision";
    system: string;
    prompt: string;
    images?: AiCallImage[];
  },
  schema: Schema,
): Promise<ModelAnswer<z.output<Schema>>> {
  try {
    const { text } = await services.ctx.ai.complete(request);
    const parsed = schema.safeParse(jsonIn(text));
    return parsed.success ? { status: "read", value: parsed.data } : { status: "unreadable" };
  } catch (error: unknown) {
    services.ctx.logger.info("the model did not answer", {
      code: aiErrorCode(error),
      error: error instanceof Error ? error.message : String(error),
    });
    return { status: "unavailable" };
  }
}
