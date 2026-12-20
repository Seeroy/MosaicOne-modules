import {
  type HttpRequest,
  type HttpResponse,
  type HttpRoute,
  invalidRequest,
  type OwnerContext,
} from "@mosaic/sdk";
import type { z } from "zod";
import { FoodError } from "../../domain/errors.ts";
import type { ErrorCode } from "../../shared/errors.ts";

export const STATUS = {
  FOOD_NOT_FOUND: 404,
  FOOD_INVALID: 422,
  FOOD_FUTURE_DAY: 422,
  FOOD_UNKNOWN_ITEM: 422,
  FOOD_BARCODE_TAKEN: 409,
  FOOD_PICTURE_REFUSED: 422,
  FOOD_NO_VISION: 422,
  FOOD_AI_LIMIT: 429,
  FOOD_NOT_UNDERSTOOD: 422,
  FOOD_READ_FAILED: 502,
  FOOD_BUSY: 409,
  FOOD_SEARCH_OFF: 409,
  FOOD_SEARCH_FAILED: 502,
} as const satisfies Record<ErrorCode, number>;

const ownerOf = ({ userId, locale, timeZone }: HttpRequest): OwnerContext => ({
  userId,
  locale,
  timeZone,
});

export const done = { done: true } as const;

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
        if (!(error instanceof FoodError)) throw error;
        return { status: STATUS[error.code], body: { code: error.code } };
      }
    },
  };
}
