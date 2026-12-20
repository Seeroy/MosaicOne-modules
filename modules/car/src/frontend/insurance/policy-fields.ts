import type { PolicyKind } from "../../shared/kinds.ts";
import type { FieldSpec } from "../forms/specs.ts";

const COMMON: readonly FieldSpec[] = [
  { name: "insurer", kind: "text" },
  { name: "number", kind: "text" },
  { name: "startsOn", kind: "date", required: true, apart: true, pair: true },
  { name: "endsOn", kind: "date" },
  { name: "premium", kind: "number" },
];

const note: FieldSpec = { name: "note", kind: "textarea" };

export const POLICY_FIELDS: Record<PolicyKind, readonly FieldSpec[]> = {
  osago: [
    ...COMMON,
    { name: "territory", kind: "text" },
    { name: "kt", kind: "number", pair: true },
    { name: "usageMonths", kind: "number" },
    { name: "unlimitedDrivers", kind: "boolean" },
    note,
  ],
  kasko: [
    ...COMMON,
    { name: "sumInsured", kind: "number", pair: true },
    { name: "franchise", kind: "number" },
    note,
  ],
};

export const DRIVER_FIELDS: readonly FieldSpec[] = [
  { name: "name", kind: "text", required: true },
  { name: "birthDate", kind: "date", pair: true },
  { name: "licenseSince", kind: "date" },
  { name: "kbm", kind: "number" },
  { name: "isOwner", kind: "boolean" },
];

export const payoutFields = (drivers: readonly string[]): readonly FieldSpec[] => [
  {
    name: "driver",
    kind: "select",
    required: true,
    choices: drivers.map((name) => ({ value: name, label: name })),
  },
  { name: "date", kind: "date", required: true, pair: true },
  { name: "amount", kind: "number" },
  { name: "atFault", kind: "boolean" },
  { name: "note", kind: "text" },
];
