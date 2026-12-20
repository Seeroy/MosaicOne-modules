import { useModuleApi, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  DayViewSchema,
  OverviewSchema,
  ScreenshotsSchema,
  SettingsViewSchema,
  TrendsSchema,
} from "../../shared/contract.ts";
import type { Device, Period } from "../../shared/kinds.ts";

// the hub tells open pages about writes, this only covers midnight and a lost stream
const REFRESH_MS = 60_000;
const READING_MS = 3_000;

export function useOverview(period: Period, date: string | undefined) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("overview", period, date ?? "now"),
    queryFn: () => api.get("/overview", OverviewSchema, { period, ...(date && { date }) }),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export function useTrends() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("trends"),
    queryFn: () => api.get("/trends", TrendsSchema),
    refetchInterval: REFRESH_MS,
  });
}

export function useSettings() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("rules"),
    queryFn: () => api.get("/rules", SettingsViewSchema),
    refetchInterval: REFRESH_MS,
  });
}

export function useDayRecord(of: { date: string; device: Device } | null) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("day", of?.date ?? "", of?.device ?? ""),
    queryFn: () => api.get("/day", DayViewSchema, { ...of }),
    enabled: of !== null,
    // a form is filled once from a fresh read, a cached one could overwrite newer figures
    gcTime: 0,
    retry: false,
  });
}

export function useScreenshots() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("screenshots"),
    queryFn: () => api.get("/screenshots", ScreenshotsSchema),
    refetchInterval: (query) =>
      query.state.data?.screenshots.some(
        (shot) => !shot.stale && (shot.status === "queued" || shot.status === "reading"),
      )
        ? READING_MS
        : REFRESH_MS,
  });
}
