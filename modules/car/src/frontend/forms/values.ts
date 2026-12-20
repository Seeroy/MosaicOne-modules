import type { FieldValues } from "./specs.ts";

/** what the form holds as a body: empty fields are left out */
export const bodyOf = (values: FieldValues): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined && value !== ""),
  );

/** only what differs from the record as it was, an emptied field is cleared with null */
export function changesOf(before: FieldValues, after: FieldValues): Record<string, unknown> {
  const names = new Set([...Object.keys(before), ...Object.keys(after)]);
  return Object.fromEntries(
    [...names].flatMap((name) => {
      const was = before[name] === "" ? undefined : before[name];
      const is = after[name] === "" ? undefined : after[name];
      return was === is ? [] : [[name, is ?? null]];
    }),
  );
}

/** fields of a record or a car as the values of a form */
export const valuesFrom = (source: object, names: readonly string[]): FieldValues =>
  Object.fromEntries(
    Object.entries(source).flatMap(([name, value]) =>
      names.includes(name) &&
      (typeof value === "string" || typeof value === "number" || typeof value === "boolean")
        ? [[name, value]]
        : [],
    ),
  );
