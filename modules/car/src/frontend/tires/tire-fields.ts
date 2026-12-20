import { SEASONS } from "../../shared/kinds.ts";
import type { FieldSpec } from "../forms/specs.ts";

const SET: readonly FieldSpec[] = [
  { name: "season", kind: "select", options: SEASONS, words: "seasons" },
  { name: "brand", kind: "text", pair: true },
  { name: "model", kind: "text" },
  { name: "size", kind: "text" },
  { name: "studded", kind: "boolean" },
  { name: "dotWeek", kind: "number", pair: true },
  { name: "dotYear", kind: "number" },
  { name: "initialMileage", kind: "number" },
];

export const SET_FIELDS: readonly FieldSpec[] = [
  ...SET,
  { name: "storage", kind: "text" },
  { name: "note", kind: "textarea" },
];

export const NEW_SET_FIELDS = SET;

/** the day a set that is on the car was put on, asked only of such a set */
export const MOUNTED_FIELD: FieldSpec = { name: "mountedOn", kind: "date" };

export const SWAP_FIELDS: readonly FieldSpec[] = [
  { name: "odometer", kind: "number", required: true, pair: true },
  { name: "cost", kind: "number" },
  { name: "date", kind: "datetime", fold: true },
  { name: "place", kind: "text", fold: true },
];

export const WHEEL_FIELDS: readonly FieldSpec[] = [
  { name: "dotWeek", kind: "number", pair: true },
  { name: "dotYear", kind: "number" },
  { name: "note", kind: "textarea" },
];
