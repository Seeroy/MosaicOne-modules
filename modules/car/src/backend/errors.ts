import { ModuleError } from "@mosaic/sdk";
import type { ErrorCode } from "../shared/errors.ts";

/** a refusal the hub words from `locales`; the message is for the model, which corrects the call by it */
export class CarError extends ModuleError {
  constructor(
    override readonly code: ErrorCode,
    message: string,
  ) {
    super(code, {}, message);
  }
}
