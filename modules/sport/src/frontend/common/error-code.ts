import { ModuleApiError } from "@mosaic/sdk/frontend";
import { ErrorBodySchema } from "../../shared/contract.ts";
import type { ErrorCode } from "../../shared/errors.ts";

export const errorCodeOf = (error: unknown): ErrorCode | undefined =>
  error instanceof ModuleApiError ? ErrorBodySchema.safeParse(error.body).data?.code : undefined;
