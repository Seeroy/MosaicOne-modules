import type { z } from "zod";
import type { Services } from "../services.ts";

/** an export of an optional dependency: null when it is not installed or answers with something else */
export async function ask<Schema extends z.ZodType>(
  services: Services,
  userId: string,
  target: { module: string; fn: string; args: unknown },
  schema: Schema,
): Promise<z.output<Schema> | null> {
  try {
    const answer = await services.ctx.modules.call(target.module, target.fn, target.args, {
      userId,
    });
    return schema.parse(answer);
  } catch (error: unknown) {
    services.ctx.logger.info(`${target.module} did not answer ${target.fn}`, {
      error: error instanceof Error ? error.message.slice(0, 300) : String(error),
    });
    return null;
  }
}
