import { isLocalDateTime } from "@mosaic/sdk";
import { z } from "zod";

export const Id = z.uuid();

export const Day = z.iso.date("a day like 2026-12-04");

export const LocalTime = z
  .string()
  .refine(isLocalDateTime, "wall-clock time like 2026-12-04T10:00")
  .meta({ format: "local-date-time" });

export const ProjectName = z.string().trim().min(1).max(100);

export const Note = z.string().trim().max(1000);

export const Tags = z.array(z.string().trim().min(1).max(40)).max(10);

export const PeriodName = z.enum(["day", "week", "month"]);
