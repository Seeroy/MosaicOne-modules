import { ModuleApiError, useModuleApi, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Overview, Removed, Saved } from "../contract.ts";

export function useOverview() {
  const api = useModuleApi();
  const key = useModuleQueryKey()("overview");
  return useQuery({ queryKey: key, queryFn: () => api.get("/overview", Overview) });
}

export function useSave(path: "/subscription" | "/payment") {
  const api = useModuleApi();
  const key = useModuleQueryKey()("overview");
  const queries = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => api.send("POST", path, Saved, { body }),
    onSuccess: () => queries.invalidateQueries({ queryKey: key }),
    onError: (error) => {
      if (error instanceof ModuleApiError && error.status === 409) {
        void queries.invalidateQueries({ queryKey: key });
      }
    },
  });
}

export function useRemove(path: "/subscription/delete" | "/payment/delete") {
  const api = useModuleApi();
  const key = useModuleQueryKey()("overview");
  const queries = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.send("POST", path, Removed, { body: { id } }),
    onSuccess: () => queries.invalidateQueries({ queryKey: key }),
  });
}
