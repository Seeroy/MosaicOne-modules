import { useModuleApi, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { useQuery } from "@tanstack/react-query";
import { EntrySchema } from "./work-api.ts";

/** The entry a link points at, which need not be in the period on the screen */
export function useEntry(id: string | undefined) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("entry", id ?? ""),
    queryFn: () => api.get("/entry", EntrySchema, { id: id ?? "" }),
    enabled: id !== undefined,
    retry: false,
  });
}
