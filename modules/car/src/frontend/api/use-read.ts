import { useModuleApi, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { z } from "zod";

// the hub tells open pages about writes, this only covers midnight and a lost stream
export const REFRESH_MS = 60_000;

export type Query = Record<string, string | undefined>;

export const given = (query: Query): Record<string, string> =>
  Object.fromEntries(
    Object.entries(query).flatMap(([name, value]) => (value ? [[name, value]] : [])),
  );

/** one reading of a route of the module, the last answer stays while another one is on the way */
export function useRead<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  query: Query = {},
  { enabled = true, keep = true }: { enabled?: boolean; keep?: boolean } = {},
) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  const asked = given(query);
  return useQuery({
    queryKey: key(path, asked),
    queryFn: () => api.get(path, schema, asked),
    ...(keep && { placeholderData: keepPreviousData }),
    refetchInterval: REFRESH_MS,
    retry: false,
    enabled,
  });
}
