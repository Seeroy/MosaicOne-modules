import type { MealForm } from "../editor/meal-form.ts";

/** what the one window of the diary shows */
export type Opened =
  | { kind: "new"; initial: MealForm; unknown: readonly string[] }
  | { kind: "saved"; id: string }
  | { kind: "review"; id: string }
  | { kind: "photo"; files: readonly File[] }
  | { kind: "barcode" };
