import { z } from "zod";
import { ERROR_CODES } from "./errors.ts";
import { Day, Id, NightFieldsSchema, Time } from "./input.ts";
import {
  FACTORS,
  IMAGE_TYPES,
  LEVELS,
  OUTSIDE,
  SCORE_PARTS,
  SCREENSHOT_STATUSES,
  SOURCES,
  VERDICTS,
  WAKE_FROM,
} from "./kinds.ts";
import { MAX_IMAGE_BYTES, MAX_IMAGES, MAX_NIGHTS_PER_READING } from "./limits.ts";

/** What the screens send to the routes of the module and what they get back */

const Nullable = z.number().nullable();

export const PartSchema = z.discriminatedUnion("key", [
  z.object({
    key: z.literal("duration"),
    points: z.number(),
    asleep: z.number(),
    target: z.number(),
  }),
  z.object({
    key: z.literal("regularity"),
    points: z.number(),
    bedOff: z.number(),
    wakeOff: z.number(),
    nights: z.number(),
  }),
  z.object({ key: z.literal("deep"), points: z.number(), share: z.number() }),
  z.object({
    key: z.literal("continuity"),
    points: z.number(),
    awake: Nullable,
    awakenings: Nullable,
  }),
]);
export type PartView = z.output<typeof PartSchema>;

export const ScoreSchema = z.object({
  score: z.number(),
  level: z.enum(LEVELS),
  parts: z.array(PartSchema),
  missing: z.array(z.enum(SCORE_PARTS)),
});
export type ScoreView = z.output<typeof ScoreSchema>;

export const NightSchema = z.object({
  id: Id,
  date: Day,
  bedTime: Time.nullable(),
  wakeTime: Time.nullable(),
  asleep: z.number(),
  asleepMinutes: Nullable,
  awakeMinutes: Nullable,
  awakenings: Nullable,
  deepMinutes: Nullable,
  remMinutes: Nullable,
  lightMinutes: Nullable,
  heartRateAvg: Nullable,
  heartRateMin: Nullable,
  feeling: Nullable,
  note: z.string(),
  source: z.enum(SOURCES),
  quality: ScoreSchema,
});
export type NightView = z.output<typeof NightSchema>;

export const AveragesSchema = z.object({
  nights: z.number(),
  asleep: z.number(),
  score: z.number(),
  bedTime: Time.nullable(),
  wakeTime: Time.nullable(),
  bedSpread: Nullable,
  deepShare: Nullable,
  heartRate: Nullable,
  feeling: Nullable,
});

export const OverviewSchema = z.object({
  today: Day,
  target: z.number(),
  latest: NightSchema.nullable(),
  /** the last seven days, a day without a night is simply absent */
  week: z.array(NightSchema),
  recent: z.array(NightSchema),
  averages: AveragesSchema.nullable(),
  before: AveragesSchema.nullable(),
});
export type Overview = z.output<typeof OverviewSchema>;

export const ColumnSchema = z.object({
  from: Day,
  nights: z.number(),
  asleep: Nullable,
  score: Nullable,
  deep: Nullable,
  rem: Nullable,
  light: Nullable,
});
export type ColumnView = z.output<typeof ColumnSchema>;

export const TrendsSchema = z.object({
  today: Day,
  target: z.number(),
  /** a column is a night, or a week of nights in the long period */
  weekly: z.boolean(),
  columns: z.array(ColumnSchema),
  averages: AveragesSchema.nullable(),
  before: AveragesSchema.nullable(),
});
export type Trends = z.output<typeof TrendsSchema>;

const SideSchema = z.object({
  nights: z.number(),
  asleep: z.number(),
  score: z.number(),
  bed: Nullable,
  feeling: Nullable,
});
export type SideView = z.output<typeof SideSchema>;

export const FindingSchema = z.object({
  factor: z.enum(FACTORS),
  with: SideSchema,
  without: SideSchema,
  verdict: z.enum(VERDICTS),
  examples: z.array(z.object({ id: Id, date: Day })),
});
export type FindingView = z.output<typeof FindingSchema>;

export const PatternsSchema = z.object({
  nights: z.number(),
  findings: z.array(FindingSchema),
  waiting: z.array(z.object({ factor: z.enum(FACTORS), with: z.number(), without: z.number() })),
  unavailable: z.array(z.enum(OUTSIDE)),
});
export type PatternsView = z.output<typeof PatternsSchema>;

export const TonightSchema = z.object({
  date: Day,
  wakeDate: Day,
  wakeTime: Time,
  wakeFrom: z.enum(WAKE_FROM),
  bedTime: Time,
  sleepMinutes: z.number(),
  /** worded by the module in the owner's language */
  reasons: z.array(z.string()),
  early: z.boolean(),
  shortStreak: z.boolean(),
  unavailable: z.array(z.enum(OUTSIDE)),
});

export const OneNightSchema = z.object({ night: NightSchema.nullable() });
export const SavedSchema = z.object({ id: Id });
export const DoneSchema = z.object({ done: z.literal(true) });

export const ReplaceSchema = NightFieldsSchema.extend({ id: Id });

export const ScreenshotSchema = z.object({
  id: Id,
  status: z.enum(SCREENSHOT_STATUSES),
  date: Day,
  error: z.enum(ERROR_CODES).nullable().catch("SLEEP_READ_FAILED"),
  /** being read for too long, the owner may start it again */
  stale: z.boolean(),
  nights: z.array(NightFieldsSchema),
});
export type ScreenshotView = z.output<typeof ScreenshotSchema>;
export const ScreenshotsSchema = z.object({ screenshots: z.array(ScreenshotSchema) });

const Base64 = z
  .string()
  .max(Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 4)
  .regex(/^[A-Za-z0-9+/]+={0,2}$/);

export const UploadSchema = z.object({
  images: z.array(Base64).min(1).max(MAX_IMAGES),
  date: Day.optional(),
});
export type UploadBody = z.input<typeof UploadSchema>;

export const AcceptSchema = z.object({
  id: Id,
  nights: z.array(NightFieldsSchema).min(1).max(MAX_NIGHTS_PER_READING),
});

export const IMAGE_ACCEPT = IMAGE_TYPES.join(",");

export const ErrorBodySchema = z.object({ code: z.enum(ERROR_CODES) });
