import type { FieldSpec } from "../forms/specs.ts";

export const REMINDER_FIELDS: readonly FieldSpec[] = [
  { name: "title", kind: "text", required: true },
  { name: "intervalKm", kind: "number", apart: true, pair: true },
  { name: "intervalMonths", kind: "number" },
  { name: "lastDoneOn", kind: "date", fold: true },
  { name: "lastDoneOdometer", kind: "number", fold: true },
];

export const REMINDER_CHANGE_FIELDS: readonly FieldSpec[] = [
  ...REMINDER_FIELDS,
  { name: "active", kind: "boolean", apart: true },
];
