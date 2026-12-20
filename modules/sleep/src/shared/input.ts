import { z } from "zod";
import { TIME } from "./clock.ts";
import { isDay } from "./days.ts";
import {
  MAX_AWAKENINGS,
  MAX_HEART_RATE,
  MAX_NOTE,
  MAX_SPAN,
  MIN_ASLEEP,
  MIN_HEART_RATE,
} from "./limits.ts";

export const Id = z.uuid();
export const Day = z.string().refine(isDay, "a real day YYYY-MM-DD");
export const Time = z.string().regex(TIME, "a time HH:mm");
const Minutes = z.number().int().min(0).max(MAX_SPAN);
const HeartRate = z.number().int().min(MIN_HEART_RATE).max(MAX_HEART_RATE);

const figures = {
  bedTime: Time.nullable().optional().describe("when the owner went to bed, HH:mm"),
  wakeTime: Time.nullable().optional().describe("when the owner got up, HH:mm"),
  asleepMinutes: Minutes.min(MIN_ASLEEP)
    .nullable()
    .optional()
    .describe("time actually asleep; left out it is counted from the two times"),
  awakeMinutes: Minutes.nullable().optional().describe("time awake during the night"),
  awakenings: z.number().int().min(0).max(MAX_AWAKENINGS).nullable().optional(),
  deepMinutes: Minutes.nullable().optional().describe("deep sleep"),
  remMinutes: Minutes.nullable().optional().describe("REM sleep"),
  lightMinutes: Minutes.nullable().optional().describe("light or core sleep"),
  heartRateAvg: HeartRate.nullable().optional().describe("average heart rate while asleep"),
  heartRateMin: HeartRate.nullable().optional().describe("lowest heart rate while asleep"),
  feeling: z
    .number()
    .int()
    .min(1)
    .max(5)
    .nullable()
    .optional()
    .describe("how rested the owner feels, 1 awful to 5 great; only when the owner says it"),
  note: z.string().trim().max(MAX_NOTE).optional(),
};

export const NightFieldsSchema = z.object({
  date: Day.describe("the day the owner woke up, the night before it is this night"),
  ...figures,
});
export type NightFields = z.output<typeof NightFieldsSchema>;

export const LogSchema = NightFieldsSchema.extend({
  date: Day.optional().describe("the day of waking up, today when left out"),
});
