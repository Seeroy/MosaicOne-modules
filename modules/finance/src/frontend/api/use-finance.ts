import { useModuleApi, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  BookSchema,
  BudgetsSchema,
  ImportListSchema,
  OperationDetailSchema,
  OperationListSchema,
  OverviewSchema,
} from "../../shared/contract.ts";

// the hub tells open pages about writes, this only covers midnight and a lost stream
const REFRESH_MS = 60_000;

const given = (query: Record<string, string | undefined>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(query).flatMap(([name, value]) => (value ? [[name, value]] : [])),
  );

export function useBook() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("book"),
    queryFn: () => api.get("/book", BookSchema),
    refetchInterval: REFRESH_MS,
  });
}

export function useOverview(month: string | undefined) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("overview", month ?? ""),
    queryFn: () => api.get("/overview", OverviewSchema, given({ month })),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export interface OperationQuery {
  month?: string | undefined;
  kind?: string | undefined;
  account?: string | undefined;
  category?: string | undefined;
  q?: string | undefined;
  shown?: string | undefined;
}

export function useOperations(query: OperationQuery, enabled: boolean) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  const asked = given({ ...query });
  return useQuery({
    queryKey: key("operations", asked),
    queryFn: () => api.get("/operations", OperationListSchema, asked),
    enabled,
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export function useOperation(id: string | undefined) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("operation", id ?? ""),
    queryFn: () => api.get("/operation", OperationDetailSchema, { id: id ?? "" }),
    enabled: id !== undefined,
    retry: false,
  });
}

export function useBudgets(month: string | undefined) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("budgets", month ?? ""),
    queryFn: () => api.get("/budgets", BudgetsSchema, given({ month })),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export function useImports(enabled: boolean) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("imports"),
    queryFn: () => api.get("/imports", ImportListSchema),
    enabled,
  });
}
