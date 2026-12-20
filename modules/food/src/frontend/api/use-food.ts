import { useModuleApi, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  CatalogueSchema,
  DaySchema,
  GoalsViewSchema,
  OneMealSchema,
  OneProductSchema,
  PhotosSchema,
  ProductsSchema,
  ReportSchema,
} from "../../shared/contract.ts";
import type { Period } from "../../shared/kinds.ts";

// the hub tells open pages about writes, this only covers midnight and a lost stream
const REFRESH_MS = 60_000;
const READING_MS = 3_000;

export function useDay(date: string | null) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("day", date ?? ""),
    queryFn: () => api.get("/day", DaySchema, date ? { date } : {}),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export function useReport(period: Period) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("report", period),
    queryFn: () => api.get("/report", ReportSchema, { period }),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export function useGoals() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("goals"),
    queryFn: () => api.get("/goals", GoalsViewSchema),
  });
}

export function useMeal(id: string) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("meal", id),
    queryFn: () => api.get("/meal", OneMealSchema, { id }),
    // a form is filled once from a fresh read, a cached one could overwrite newer figures
    gcTime: 0,
    retry: false,
  });
}

export function useProducts(query: string, filter: string) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("products", query, filter),
    queryFn: () => api.get("/products", ProductsSchema, { query, filter }),
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: string) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("product", id),
    queryFn: () => api.get("/product", OneProductSchema, { id }),
    gcTime: 0,
    retry: false,
  });
}

export function useCatalogue(query: string) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("catalogue", query),
    queryFn: () => api.get("/catalogue", CatalogueSchema, { query }),
    placeholderData: keepPreviousData,
  });
}

export function usePhotos() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("photos"),
    queryFn: () => api.get("/photos", PhotosSchema),
    refetchInterval: (query) =>
      query.state.data?.photos.some(
        (photo) => !photo.stale && (photo.status === "queued" || photo.status === "reading"),
      )
        ? READING_MS
        : REFRESH_MS,
  });
}
