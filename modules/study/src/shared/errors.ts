// each code has a title, an explanation and an action in `locales`

export const ERROR_CODES = [
  "STUDY_FILE_TOO_LARGE",
  "STUDY_FILE_BLOCKED",
  "STUDY_UPLOAD_INCOMPLETE",
  "STUDY_NOT_FOUND",
  "STUDY_INVALID",
  "STUDY_TASKS_OFF",
  "STUDY_TASKS_UNAVAILABLE",
  "STUDY_NOTES_UNAVAILABLE",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
