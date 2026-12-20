import type { ErrorCode } from "../../shared/errors.ts";

/** a picture the device itself could not make ready */
export class PictureRefused extends Error {
  readonly code = "SCREENTIME_PICTURE_REFUSED" satisfies ErrorCode;
}
