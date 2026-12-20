import type { ProductForm } from "./product-form.ts";

export type Opened =
  | { kind: "new"; initial: ProductForm }
  | { kind: "saved"; id: string }
  | { kind: "barcode" };
