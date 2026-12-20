export const SOURCES = ["manual", "chat", "screenshot", "command"] as const;
export type Source = (typeof SOURCES)[number];

export const LEVELS = ["good", "fair", "poor"] as const;
export type Level = (typeof LEVELS)[number];

export const SCORE_PARTS = ["duration", "regularity", "deep", "continuity"] as const;
export type ScorePart = (typeof SCORE_PARTS)[number];

export const PERIODS = ["week", "month", "quarter"] as const;
export type Period = (typeof PERIODS)[number];
// a quarter is whole weeks, as its chart has a column a week
export const PERIOD_DAYS = { week: 7, month: 30, quarter: 91 } as const satisfies Record<
  Period,
  number
>;

export const FEELINGS = [1, 2, 3, 4, 5] as const;

export const FACTORS = [
  "workout",
  "hardWorkout",
  "lateWorkout",
  "lateEvent",
  "busyDay",
  "earlyStart",
  "weekend",
  "lateBed",
] as const;
export type Factor = (typeof FACTORS)[number];

export const VERDICTS = [
  "shorter",
  "longer",
  "worse",
  "better",
  "laterBed",
  "earlierBed",
  "same",
] as const;
export type Verdict = (typeof VERDICTS)[number];

/** what the advice and the patterns read besides the nights */
export const OUTSIDE = ["calendar", "sport", "tasks"] as const;
export type Outside = (typeof OUTSIDE)[number];

export const WAKE_FROM = ["event", "setting", "usual", "default"] as const;
export type WakeFrom = (typeof WAKE_FROM)[number];

export const ADVICE_MODES = ["early", "always", "off"] as const;

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];

export const SCREENSHOT_STATUSES = ["queued", "reading", "ready", "failed"] as const;
export type ScreenshotStatus = (typeof SCREENSHOT_STATUSES)[number];
