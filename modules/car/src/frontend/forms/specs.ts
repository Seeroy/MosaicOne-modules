import type { SchemaFields } from "@mosaic/ui/components/schema-form";
import type { ComponentProps } from "react";

export type FieldValues = ComponentProps<typeof SchemaFields>["values"];

export type FieldKind = "text" | "textarea" | "number" | "date" | "datetime" | "boolean" | "select";

/** a field of a form before it gets its words: `name` is also the key of its label */
export interface FieldSpec {
  name: string;
  kind: FieldKind;
  required?: boolean;
  /** values of a select, worded by `<words>.<value>` */
  options?: readonly string[];
  words?: string;
  /** values of a select that name themselves, such as the drivers of the owner */
  choices?: ReadonlyArray<{ value: string; label: string }>;
  /** stands in one row with the field after it */
  pair?: boolean;
  /** begins a card of its own */
  apart?: boolean;
  /** hidden under "more" until asked for or already filled */
  fold?: boolean;
}
