export const LAB_STATUSES = ["not_started", "in_progress", "ready", "submitted", "rework"] as const;
export type LabStatus = (typeof LAB_STATUSES)[number];

export const LESSON_KINDS = ["lecture", "practice", "lab"] as const;
export type LessonKind = (typeof LESSON_KINDS)[number];

/** `next_lesson` waits for a lesson of the subject after a day */
export const DUE_MODES = ["date", "next_lesson", "none"] as const;
export type DueMode = (typeof DUE_MODES)[number];

/** `material` of a subject, `assignment` and `report` of a lab or a homework */
export const FILE_ROLES = ["material", "assignment", "report"] as const;
export type FileRole = (typeof FILE_ROLES)[number];

export const MANUAL_SOURCE = "manual";
export const CALENDAR_SOURCE = "calendar";
