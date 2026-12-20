// each code has its status in the manifest and its words in `locales`

export const ERROR_CODES = [
  "SLEEP_NOT_FOUND",
  "SLEEP_INVALID",
  "SLEEP_FUTURE_NIGHT",
  "SLEEP_DATE_TAKEN",
  "SLEEP_PICTURE_REFUSED",
  "SLEEP_NO_VISION",
  "SLEEP_AI_LIMIT",
  "SLEEP_NOT_UNDERSTOOD",
  "SLEEP_READ_FAILED",
  "SLEEP_BUSY",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
