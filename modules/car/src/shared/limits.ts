export const MAX_CARS = 20;
export const MAX_ENTRIES_PER_CAR = 5000;
export const MAX_ITEMS = 100;
export const MAX_REMINDERS_PER_CAR = 50;
export const MAX_TIRE_SETS_PER_CAR = 20;
export const MAX_SCHEDULE_ITEMS = 40;
export const MAX_FILES_PER_ENTRY = 10;
/** pages of one policy: a sheet with its back, the rules */
export const MAX_FILES_PER_POLICY = 5;
export const MAX_POLICIES_PER_CAR = 50;
export const MAX_DRIVERS = 20;
export const MAX_PAYOUTS = 200;
export const MAX_MATCH_WORDS = 10;

export const MAX_ODOMETER = 5_000_000;
export const MAX_COST = 100_000_000;
export const MAX_LITERS = 2000;

export const MAX_NAME = 60;
export const MAX_TITLE = 120;
export const MAX_NOTE = 1000;

/** a photo or a document as the screens send it */
export const MAX_FILE_BYTES = 8 * 1024 * 1024;

export const PAGE_SIZE = 50;
/** base64 of a file of MAX_FILE_BYTES */
export const MAX_UPLOAD_CHARS = Math.ceil(MAX_FILE_BYTES / 3) * 4;
