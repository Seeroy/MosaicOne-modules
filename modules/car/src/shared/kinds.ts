export const ENTRY_TYPES = ["fuel", "repair", "mileage", "tires", "expense"] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export const ENTRY_SOURCES = ["manual", "chat", "photo", "voice", "insurance"] as const;
export type EntrySource = (typeof ENTRY_SOURCES)[number];

export const BODY_TYPES = [
  "sedan",
  "hatchback",
  "liftback",
  "wagon",
  "crossover",
  "suv",
  "coupe",
  "convertible",
  "minivan",
  "pickup",
  "van",
  "other",
] as const;
export type BodyType = (typeof BODY_TYPES)[number];

export const FUEL_TYPES = ["petrol", "diesel", "lpg", "electric", "hybrid"] as const;
export type FuelType = (typeof FUEL_TYPES)[number];

export const ITEM_KINDS = ["work", "part"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export const TIRE_ACTIONS = [
  "seasonal_swap",
  "mounting",
  "balancing",
  "repair",
  "purchase",
  "storage",
  "other",
] as const;
export type TireAction = (typeof TIRE_ACTIONS)[number];

export const SEASONS = ["summer", "winter", "all_season"] as const;
export type Season = (typeof SEASONS)[number];

export const TIRE_STATUSES = ["mounted", "stored", "retired"] as const;
export type TireStatus = (typeof TIRE_STATUSES)[number];

export const RETIRE_REASONS = ["sold", "worn", "damaged", "other"] as const;
export type RetireReason = (typeof RETIRE_REASONS)[number];

export const WHEEL_POSITIONS = [
  "front_left",
  "front_right",
  "rear_left",
  "rear_right",
  "spare",
] as const;
export type WheelPosition = (typeof WHEEL_POSITIONS)[number];

export const EXPENSE_CATEGORIES = [
  "wash",
  "parking",
  "fine",
  "insurance",
  "tax",
  "toll",
  "accessories",
  "other",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const POLICY_KINDS = ["osago", "kasko"] as const;
export type PolicyKind = (typeof POLICY_KINDS)[number];

export const POLICY_STATES = ["future", "active", "soon", "expired"] as const;
export type PolicyState = (typeof POLICY_STATES)[number];

export const REPORT_KINDS = ["pdf", "csv"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export const SCHEDULE_SOURCES = ["web", "ai", "manual"] as const;
export type ScheduleSource = (typeof SCHEDULE_SOURCES)[number];

export const FILE_ORIGINS = ["chat", "upload"] as const;
export type FileOrigin = (typeof FILE_ORIGINS)[number];

export type FileRole = "receipt" | "photo" | "policy";

export const CONSUMPTION_MODES = ["all", "last_fill", "last_month"] as const;
export type ConsumptionMode = (typeof CONSUMPTION_MODES)[number];

export const PACE_WINDOWS = ["month", "quarter", "year", "all"] as const;
export type PaceWindow = (typeof PACE_WINDOWS)[number];

export const PERIODS = ["month", "prev_month", "quarter", "half", "year", "all"] as const;
export type Period = (typeof PERIODS)[number];
