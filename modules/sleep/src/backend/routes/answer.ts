import {
  type HttpRequest,
  type HttpResponse,
  type HttpRoute,
  invalidRequest,
  type OwnerContext,
} from "@mosaic/sdk";
import type { z } from "zod";
import { SleepError } from "../../domain/errors.ts";
import type { ErrorCode } from "../../shared/errors.ts";

export const STATUS = {
  SLEEP_NOT_FOUND: 404,
  SLEEP_INVALID: 422,
  SLEEP_FUTURE_NIGHT: 422,
  SLEEP_DATE_TAKEN: 409,
  SLEEP_PICTURE_REFUSED: 422,
  SLEEP_NO_VISION: 422,
  SLEEP_AI_LIMIT: 429,
  SLEEP_NOT_UNDERSTOOD: 422,
  SLEEP_READ_FAILED: 502,
  SLEEP_BUSY: 409,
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
  options: { status?: number; records?: string } = {},
): HttpRoute {
  return {
    method,
    path,
    ...(options.records && { records: options.records }),
    handler: async (request): Promise<HttpResponse> => {
      const bodiless = method === "GET" || method === "DELETE";
      const input = schema.safeParse(bodiless ? request.query : request.body);
      if (!input.success) return invalidRequest(input.error);
      try {
        return { status: options.status ?? 200, body: await handler(input.data, ownerOf(request)) };
      } catch (error: unknown) {
        if (!(error instanceof SleepError)) throw error;
        return { status: STATUS[error.code], body: { code: error.code } };
      }
    },
  };
}
