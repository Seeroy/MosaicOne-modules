import type { ExportHandler } from "@mosaic/sdk";
import { z } from "zod";
import { MAX_NAME, MAX_PUSHED_LESSONS, MAX_PUSHED_SUBJECTS } from "../shared/limits.ts";
import { LESSON_KINDS } from "../shared/states.ts";
import { dropSource } from "./actions/lessons.ts";
import { pushSchedule } from "./actions/push.ts";
import type { Services } from "./services.ts";
import { Day, Name, Time } from "./tools/schemas.ts";

const Key = z.string().min(1).max(200);

export const PushSchema = z.object({
  label: Name,
  from: Day,
  to: Day.optional(),
  subjects: z
    .array(z.object({ key: Key, name: Name, teacher: z.string().trim().max(MAX_NAME).optional() }))
    .max(MAX_PUSHED_SUBJECTS),
  lessons: z
    .array(
      z.object({
        subject: Key,
        date: Day,
        start: Time.optional(),
        end: Time.optional(),
        kind: z.enum(LESSON_KINDS).nullable().optional(),
      }),
    )
    .max(MAX_PUSHED_LESSONS),
});

/**
 * What a package that depends on this one may call: it hands over subjects and lessons, which are kept
 * under its id and replaced by its next push
 */
export function studyExports(services: Services): Record<string, ExportHandler> {
  return {
    syncSchedule: (args, { userId, caller }) =>
      pushSchedule(services, userId, caller, PushSchema.parse(args)),
    removeSchedule: async (_args, { userId, caller }) => ({
      removed: await dropSource(services, userId, caller),
    }),
  };
}
