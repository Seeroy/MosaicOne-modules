import {
  type HttpRequest,
  type HttpResponse,
  type HttpRoute,
  invalidRequest,
  type OwnerContext,
} from "@mosaic/sdk";
import type { z } from "zod";
import type { ErrorCode } from "../../shared/errors.ts";
import { SportError } from "../errors.ts";

/** the same numbers stand in `errors` of the manifest */
export const STATUS = {
  SPORT_NOT_FOUND: 404,
  SPORT_INVALID: 422,
  SPORT_FUTURE_DONE: 422,
  SPORT_NAME_TAKEN: 409,
  SPORT_NOT_UNDERSTOOD: 422,
  SPORT_VISIT_DATE: 422,
  SPORT_ALREADY_VISITED: 409,
  SPORT_BAD_TERM: 422,
  SPORT_WHICH_MEMBERSHIP: 422,
  SPORT_FREEZE_OVERLAP: 409,
  SPORT_NOT_FROZEN: 409,
  SPORT_WORKOUT_TAKEN: 409,
} as const satisfies Record<ErrorCode, number>;

export const ownerOf = ({ userId, locale, timeZone }: HttpRequest): OwnerContext => ({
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
        if (!(error instanceof SportError)) throw error;
        return { status: STATUS[error.code], body: { code: error.code } };
      }
    },
  };
}
