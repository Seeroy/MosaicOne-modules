// each code has its status in the manifest and its words in `locales`

export const ERROR_CODES = [
  "SCREENTIME_NOT_FOUND",
  "SCREENTIME_INVALID",
  "SCREENTIME_FUTURE_DAY",
  "SCREENTIME_NAME_TAKEN",
  "SCREENTIME_TOO_MANY",
  "SCREENTIME_PICTURE_REFUSED",
  "SCREENTIME_NO_VISION",
  "SCREENTIME_AI_LIMIT",
  "SCREENTIME_NOT_UNDERSTOOD",
  "SCREENTIME_READ_FAILED",
  "SCREENTIME_BUSY",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
