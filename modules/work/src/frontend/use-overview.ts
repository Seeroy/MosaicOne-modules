import { useModuleApi, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { OverviewSchema, type Period } from "./work-api.ts";

// the hub tells open pages about writes, this only covers midnight and a lost stream
const REFRESH_MS = 60_000;

/** `date` undefined is today on the owner's clock, which the module knows and the browser may not */
export function useOverview(period: Period, date: string | undefined) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("overview", period, date ?? "today"),
    queryFn: () => api.get("/overview", OverviewSchema, { period, ...(date && { date }) }),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}
