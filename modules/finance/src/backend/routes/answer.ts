import {
  type HttpRequest,
  type HttpResponse,
  type HttpRoute,
  invalidRequest,
  type OwnerContext,
} from "@mosaic/sdk";
import type { z } from "zod";
import { FinanceError } from "../../domain/errors.ts";
import type { ErrorCode } from "../../shared/errors.ts";

const STATUS = {
  FINANCE_NOT_FOUND: 404,
  FINANCE_BAD_AMOUNT: 422,
  FINANCE_BAD_DATE: 422,
  FINANCE_UNKNOWN_ACCOUNT: 422,
  FINANCE_UNKNOWN_CATEGORY: 422,
  FINANCE_CURRENCY_MISMATCH: 422,
  FINANCE_SAME_ACCOUNT: 422,
  FINANCE_TO_AMOUNT_NEEDED: 422,
  FINANCE_NAME_TAKEN: 409,
  FINANCE_ACCOUNT_IN_USE: 409,
  FINANCE_LIMIT_REACHED: 409,
  FINANCE_NOT_UNDERSTOOD: 422,
  FINANCE_BAD_QR: 422,
  FINANCE_RECEIPT_RECORDED: 409,
  FINANCE_MODEL_UNAVAILABLE: 503,
  FINANCE_PHOTO_UNREADABLE: 422,
  FINANCE_FILE_UNREADABLE: 422,
  FINANCE_FILE_TOO_LARGE: 422,
  FINANCE_IMPORT_GONE: 409,
  FINANCE_NOTHING_TO_IMPORT: 422,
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
        if (!(error instanceof FinanceError)) throw error;
        return { status: STATUS[error.code], body: { code: error.code } };
      }
    },
  };
}
