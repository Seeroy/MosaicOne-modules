import { OPERATION_KINDS, type OperationKind } from "../../shared/kinds.ts";
import type { OperationQuery } from "../api/use-finance.ts";

export interface Filter {
  /** the month shown, the current one while unset */
  month: string | undefined;
  kind: OperationKind | "all";
  /** empty means any */
  account: string;
  category: string;
  q: string;
}

/** the filter a link into the list carries */
export const filterOf = (query: Readonly<Record<string, string>>): Filter => ({
  month: /^\d{4}-\d{2}$/.test(query["month"] ?? "") ? query["month"] : undefined,
  kind: OPERATION_KINDS.find((kind) => kind === query["kind"]) ?? "all",
  account: query["account"] ?? "",
  category: query["category"] ?? "",
  q: "",
});

/** words are looked for through all time, everything else within the month */
export const queryOf = (filter: Filter, month: string | undefined): OperationQuery => ({
  month: filter.q.trim() ? undefined : month,
  kind: filter.kind === "all" ? undefined : filter.kind,
  account: filter.account,
  category: filter.category,
  q: filter.q.trim(),
});
