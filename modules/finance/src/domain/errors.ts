import { ModuleError } from "@mosaic/sdk";
import type { ErrorCode } from "../shared/errors.ts";

export class FinanceError extends ModuleError {
  // the message reaches the model, which corrects the call by it
  constructor(
    override readonly code: ErrorCode,
    detail?: string,
  ) {
    super(code, {}, detail === undefined ? code : `${code}: ${detail}`);
  }
}
