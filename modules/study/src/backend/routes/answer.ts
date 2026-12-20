import {
  type HttpResponse,
  type HttpRoute,
  invalidRequest,
  type OwnerContext,
  type HttpRequest,
} from "@mosaic/sdk";
import type { z } from "zod";
import type { ErrorCode } from "../../shared/errors.ts";
import { StudyError } from "../errors.ts";

export const STATUS = {
  STUDY_NOT_FOUND: 404,
  STUDY_INVALID: 422,
  STUDY_FILE_TOO_LARGE: 422,
  STUDY_FILE_BLOCKED: 422,
  STUDY_UPLOAD_INCOMPLETE: 409,
  STUDY_TASKS_OFF: 409,
  STUDY_TASKS_UNAVAILABLE: 409,
  STUDY_NOTES_UNAVAILABLE: 409,
} as const satisfies Record<ErrorCode, number>;

export const ownerOf = ({ userId, locale, timeZone }: HttpRequest): OwnerContext => ({
  userId,
  locale,
  timeZone,
});

/** an error of the module answers with its code, the screen has the words for it */
export function route(
  method: HttpRoute["method"],
  path: string,
  handler: (request: HttpRequest) => Promise<HttpResponse>,
): HttpRoute {
  return {
    method,
    path,
    handler: async (request) => {
      try {
        return await handler(request);
      } catch (error: unknown) {
        if (!(error instanceof StudyError)) throw error;
        return { status: STATUS[error.code], body: { code: error.code } };
      }
    },
  };
}

/** runs `then` with the parsed value, else answers what is wrong with it */
export async function parsed<Schema extends z.ZodType>(
  schema: Schema,
  value: unknown,
  then: (input: z.output<Schema>) => Promise<HttpResponse>,
): Promise<HttpResponse> {
  const result = schema.safeParse(value);
  return result.success ? then(result.data) : invalidRequest(result.error);
}

export const ok = (body: unknown): HttpResponse => ({ status: 200, body });
