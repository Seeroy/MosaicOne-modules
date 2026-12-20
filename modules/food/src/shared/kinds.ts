export const MEAL_KINDS = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealKind = (typeof MEAL_KINDS)[number];

/** where a meal came from */
export const SOURCES = ["manual", "chat", "command", "photo"] as const;
export type Source = (typeof SOURCES)[number];

export const PRODUCT_KINDS = ["food", "recipe"] as const;
export type ProductKind = (typeof PRODUCT_KINDS)[number];

export const ORIGINS = ["own", "openfoodfacts"] as const;
export type Origin = (typeof ORIGINS)[number];

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];

export const PHOTO_STATUSES = ["queued", "reading", "ready", "failed"] as const;
export type PhotoStatus = (typeof PHOTO_STATUSES)[number];

export const PERIODS = ["week", "month"] as const;
export type Period = (typeof PERIODS)[number];
export const PERIOD_DAYS = { week: 7, month: 30 } as const satisfies Record<Period, number>;

/** how a day stands against its target */
export const VERDICTS = ["under", "within", "over"] as const;
export type Verdict = (typeof VERDICTS)[number];

export const TRAINING_LEVELS = ["rest", "light", "moderate", "hard"] as const;
export type TrainingLevel = (typeof TRAINING_LEVELS)[number];

/** sources of other packages the advice may read, named when one did not answer */
export const OUTSIDE = ["sport", "calendar"] as const;
export type Outside = (typeof OUTSIDE)[number];

export const ADVICE_CODES = [
  "noGoal",
  "nothingYet",
  "over",
  "left",
  "protein",
  "beforeWorkout",
  "afterWorkout",
  "workoutAdds",
  "busyMeal",
  "lowSoFar",
  "water",
] as const;
export type AdviceCode = (typeof ADVICE_CODES)[number];

export const ADVICE_TONES = ["note", "good", "watch"] as const;
export type AdviceTone = (typeof ADVICE_TONES)[number];
