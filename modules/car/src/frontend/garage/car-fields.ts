import { BODY_TYPES, FUEL_TYPES } from "../../shared/kinds.ts";
import type { FieldSpec } from "../forms/specs.ts";

const make: FieldSpec = { name: "make", kind: "text", pair: true };
const model: FieldSpec = { name: "model", kind: "text" };
const year: FieldSpec = { name: "year", kind: "number", pair: true };
const color: FieldSpec = { name: "color", kind: "text" };
const odometer: FieldSpec = { name: "odometer", kind: "number" };
const plate: FieldSpec = { name: "plate", kind: "text" };

const REST: readonly FieldSpec[] = [
  { name: "engineVolume", kind: "number", apart: true, pair: true },
  { name: "powerHp", kind: "number" },
  { name: "tankLiters", kind: "number" },
  { name: "fuelType", kind: "select", options: FUEL_TYPES, words: "fuelTypes" },
  { name: "name", kind: "text", fold: true },
  { name: "bodyType", kind: "select", options: BODY_TYPES, words: "bodyTypes", fold: true },
  { name: "currency", kind: "text", fold: true },
];

/** a car being added: the odometer stands beside the year, as it is asked for at once */
export const NEW_CAR_FIELDS: readonly FieldSpec[] = [
  make,
  model,
  year,
  odometer,
  plate,
  ...REST,
  { ...color, fold: true },
];

export const CAR_FIELDS: readonly FieldSpec[] = [
  make,
  model,
  year,
  color,
  plate,
  ...REST,
  { ...odometer, fold: true },
];

export const SALE_FIELDS: readonly FieldSpec[] = [
  { name: "soldOn", kind: "date" },
  { name: "soldOdometer", kind: "number", pair: true },
  { name: "soldPrice", kind: "number" },
  { name: "note", kind: "textarea" },
];
