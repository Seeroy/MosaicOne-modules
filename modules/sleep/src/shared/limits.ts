export const MIN_ASLEEP = 10;
export const MAX_SPAN = 1200;
export const MAX_NOTE = 500;
export const MAX_AWAKENINGS = 100;
export const MIN_HEART_RATE = 25;
export const MAX_HEART_RATE = 220;
/** apps round every figure on its own, so the parts may overshoot the whole a little */
export const ROUNDING_SPAN = 5;
export const ROUNDING_PHASES = 30;

export const MAX_IMAGES = 4;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_PENDING = 5;
export const MAX_NIGHTS_PER_READING = 4;
export const STALE_READING_MS = 10 * 60 * 1000;
export const MAX_TEXT = 500;

/** earlier nights that say what the usual hours are */
export const USUAL_DAYS = 14;
export const PATTERN_DAYS = 90;
/** a factor is compared only with this many nights on each side */
export const MIN_GROUP = 4;
