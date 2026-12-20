import {
  type HttpRequest,
  type HttpResponse,
  type HttpRoute,
  invalidRequest,
  type OwnerContext,
} from "@mosaic/sdk";
import type { z } from "zod";
import type { ErrorCode } from "../../shared/errors.ts";
import { CarError } from "../errors.ts";

/** the same numbers stand in `errors` of the manifest */
export const STATUS = {
  CAR_NOT_FOUND: 404,
  CAR_NO_CAR: 409,
  CAR_UNKNOWN_CAR: 422,
  CAR_ARCHIVED: 409,
  CAR_NAME_TAKEN: 409,
  CAR_LIMIT_REACHED: 409,
  CAR_MISSING_VALUE: 422,
  CAR_BAD_DATE: 422,
  CAR_TIRE_SET_UNKNOWN: 422,
  CAR_TIRE_SET_RETIRED: 409,
  CAR_DRIVER_UNKNOWN: 422,
  CAR_EMPTY_JOURNAL: 409,
  CAR_FILE_MISSING: 422,
  CAR_FILE_TOO_LARGE: 422,
  CAR_FILES_NOT_ALLOWED: 403,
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
): HttpRoute {
  return {
    method,
    path,
    handler: async (request): Promise<HttpResponse> => {
      const input = schema.safeParse(method === "GET" ? request.query : request.body);
      if (!input.success) return invalidRequest(input.error);
      try {
        return { status: 200, body: await handler(input.data, ownerOf(request)) };
      } catch (error: unknown) {
        if (!(error instanceof CarError)) throw error;
        return { status: STATUS[error.code], body: { code: error.code } };
      }
    },
  };
}
