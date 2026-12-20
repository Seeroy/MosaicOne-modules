import { useModuleApi, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  OneNightSchema,
  OverviewSchema,
  PatternsSchema,
  ScreenshotsSchema,
  TonightSchema,
  TrendsSchema,
} from "../../shared/contract.ts";
import type { Period } from "../../shared/kinds.ts";

// the hub tells open pages about writes, this only covers midnight and a lost stream
const REFRESH_MS = 60_000;
const READING_MS = 3_000;

export function useOverview() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("overview"),
    queryFn: () => api.get("/overview", OverviewSchema),
    refetchInterval: REFRESH_MS,
  });
}

export function useTonight() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("tonight"),
    queryFn: () => api.get("/tonight", TonightSchema),
    refetchInterval: REFRESH_MS,
  });
}

export function useTrends(period: Period) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("trends", period),
    queryFn: () => api.get("/trends", TrendsSchema, { period }),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export function usePatterns() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("patterns"),
    queryFn: () => api.get("/patterns", PatternsSchema),
  });
}

export function useNight(id: string | null) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("night", id ?? ""),
    queryFn: () => api.get("/night", OneNightSchema, { id: id ?? "" }),
    enabled: id !== null,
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
