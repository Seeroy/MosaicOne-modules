// each code has its status in the manifest and its words in `locales`

export const ERROR_CODES = [
  "FOOD_NOT_FOUND",
  "FOOD_INVALID",
  "FOOD_FUTURE_DAY",
  "FOOD_UNKNOWN_ITEM",
  "FOOD_BARCODE_TAKEN",
  "FOOD_PICTURE_REFUSED",
  "FOOD_NO_VISION",
  "FOOD_AI_LIMIT",
  "FOOD_NOT_UNDERSTOOD",
  "FOOD_READ_FAILED",
  "FOOD_BUSY",
  "FOOD_SEARCH_OFF",
  "FOOD_SEARCH_FAILED",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
