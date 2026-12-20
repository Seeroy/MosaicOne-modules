import {
  type HttpRequest,
  type HttpResponse,
  type HttpRoute,
  invalidRequest,
  type OwnerContext,
} from "@mosaic/sdk";
import type { z } from "zod";
import { ScreenTimeError } from "../../domain/errors.ts";
import type { ErrorCode } from "../../shared/errors.ts";

export const STATUS = {
  SCREENTIME_NOT_FOUND: 404,
  SCREENTIME_INVALID: 422,
  SCREENTIME_FUTURE_DAY: 422,
  SCREENTIME_NAME_TAKEN: 409,
  SCREENTIME_TOO_MANY: 422,
  SCREENTIME_PICTURE_REFUSED: 422,
  SCREENTIME_NO_VISION: 422,
  SCREENTIME_AI_LIMIT: 429,
  SCREENTIME_NOT_UNDERSTOOD: 422,
  SCREENTIME_READ_FAILED: 502,
  SCREENTIME_BUSY: 409,
} as const satisfies Record<ErrorCode, number>;

const ownerOf = ({ userId, locale, timeZone }: HttpRequest): OwnerContext => ({
  userId,
  locale,
  timeZone,
});

/** an error of the module answers with its code, the screen has the words for it */
export function route<Schema extends z.ZodType>(
  method: HttpRoute["method"],
  path: string,
  schema: Schema,
  handler: (input: z.output<Schema>, owner: OwnerContext) => Promise<unknown>,
  status = 200,
): HttpRoute {
  return {
    method,
    path,
    handler: async (request): Promise<HttpResponse> => {
      const bodiless = method === "GET" || method === "DELETE";
      const input = schema.safeParse(bodiless ? request.query : request.body);
      if (!input.success) return invalidRequest(input.error);
      try {
        return { status, body: await handler(input.data, ownerOf(request)) };
      } catch (error: unknown) {
        if (!(error instanceof ScreenTimeError)) throw error;
        return { status: STATUS[error.code], body: { code: error.code } };
      }
    },
  };
}
