import { isRealDay } from "@mosaic/sdk";
import { z } from "zod";
import { MAX_FILE_NAME, MAX_NAME, MAX_TEXT } from "../../shared/limits.ts";
import { DUE_MODES, LESSON_KINDS } from "../../shared/states.ts";

export const Id = z.uuid();
export const Day = z.string().refine(isRealDay, "a day as YYYY-MM-DD");
export const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "HH:mm");
export const Name = z.string().trim().min(1).max(MAX_NAME);
export const Text = z.string().trim().min(1).max(MAX_TEXT);

export const SubjectRef = Name.describe(
  "Name of the subject in the owner's language, nominative case (or its id)",
);

export const Files = z
  .array(
    z.object({
      artifactId: Id.describe("the attachment id from the message"),
      name: z.string().trim().min(1).max(MAX_FILE_NAME),
    }),
  )
  .min(1)
  .max(10);

export const DueShape = {
  due: z
    .enum(DUE_MODES)
    .optional()
    .describe(
      "next_lesson: due at the next lesson of the subject (the usual case); date: due on `date`; none: no deadline",
    ),
  date: Day.optional().describe("YYYY-MM-DD, with due=date"),
  after: Day.optional().describe(
    "with next_lesson: the day the task was given, today when left out; the lesson is looked for after it",
  ),
  lessonKind: z
    .enum(LESSON_KINDS)
    .nullable()
    .optional()
    .describe("with next_lesson: only a lesson of this kind, when the owner names it"),
};
