// each code has its status in the manifest and its words in `locales`

export const ERROR_CODES = [
  "SPORT_NOT_FOUND",
  "SPORT_INVALID",
  "SPORT_FUTURE_DONE",
  "SPORT_NAME_TAKEN",
  "SPORT_NOT_UNDERSTOOD",
  "SPORT_VISIT_DATE",
  "SPORT_ALREADY_VISITED",
  "SPORT_BAD_TERM",
  "SPORT_WHICH_MEMBERSHIP",
  "SPORT_FREEZE_OVERLAP",
  "SPORT_NOT_FROZEN",
  "SPORT_WORKOUT_TAKEN",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
