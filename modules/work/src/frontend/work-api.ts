import { z } from "zod";

export const EntrySchema = z.object({
  id: z.uuid(),
  project: z.string().nullable(),
  note: z.string(),
  tags: z.array(z.string()),
  /** wall-clock time of the owner, `YYYY-MM-DDTHH:mm` */
  start: z.string(),
  end: z.string().nullable(),
  startedAt: z.string(),
  minutes: z.number(),
  source: z.enum(["timer", "manual", "focus"]),
});

const ProjectSchema = z.object({ id: z.uuid(), name: z.string(), archived: z.boolean() });

export const OverviewSchema = z.object({
  now: z.string(),
  current: z.object({
    today: z.string(),
    running: EntrySchema.nullable(),
    todayMinutes: z.number(),
    weekMinutes: z.number(),
    normMinutes: z.number().nullable(),
  }),
  report: z.object({
    first: z.string(),
    last: z.string(),
    totalMinutes: z.number(),
    days: z.array(z.object({ date: z.string(), minutes: z.number() })),
    projects: z.array(z.object({ name: z.string().nullable(), minutes: z.number() })),
  }),
  entries: z.array(EntrySchema),
  projects: z.array(ProjectSchema),
});

export const ExportSchema = z.object({ filename: z.string(), csv: z.string() });

export type Entry = z.output<typeof EntrySchema>;
export type Project = z.output<typeof ProjectSchema>;
type Overview = z.output<typeof OverviewSchema>;
export type Current = Overview["current"];
export type Report = Overview["report"];
export type Period = "day" | "week" | "month";
