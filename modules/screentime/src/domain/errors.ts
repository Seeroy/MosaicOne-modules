import { ModuleError } from "@mosaic/sdk";
import type { ErrorCode } from "../shared/errors.ts";

/** a refusal the hub words from `locales`; the message is for the model, which corrects the call by it */
export class ScreenTimeError extends ModuleError {
  constructor(
    override readonly code: ErrorCode,
    detail?: string,
  ) {
    super(code, {}, detail === undefined ? code : `${code}: ${detail}`);
  }
}
