export const MAX_NAME = 120;
export const MAX_TEXT = 2000;
export const MAX_NOTE = 2000;
export const MAX_FILE_NAME = 200;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
/** one piece of an upload; as base64 in JSON it stays well under what the api takes in one request */
export const CHUNK_BYTES = 3 * 1024 * 1024;
/** how many lessons one push of a package may carry */
export const MAX_PUSHED_LESSONS = 3000;
export const MAX_PUSHED_SUBJECTS = 200;
export const MAX_NEW_LABS = 30;
export const MAX_REPEAT_WEEKS = 30;
/** how far the calendar is read: behind today at least, ahead of it, and in all (the core takes 400) */
export const CALENDAR_BEHIND_DAYS = 14;
export const CALENDAR_AHEAD_DAYS = 180;
export const CALENDAR_MAX_DAYS = 390;
/** what the module "tasks" takes for a title and notes, and "notes" for a title */
export const MAX_TASK_TITLE = 300;
export const MAX_TASK_NOTES = 10_000;
export const MAX_NOTE_TITLE = 200;
