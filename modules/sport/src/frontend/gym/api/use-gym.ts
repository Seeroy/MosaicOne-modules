import { useModuleApi, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  DayWorkoutsSchema,
  OverviewSchema,
  VisitDetailSchema,
} from "../../../shared/gym/contract.ts";

// the hub tells open pages about writes, this only covers midnight and a lost stream
const REFRESH_MS = 60_000;

export function useOverview(shown: number) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("gym", "overview", shown),
    queryFn: () => api.get("/gym/overview", OverviewSchema, { shown: String(shown) }),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export function useVisit(id: string | undefined) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("gym", "visit", id ?? ""),
    queryFn: () => api.get("/gym/visit", VisitDetailSchema, { id: id ?? "" }),
    enabled: id !== undefined,
    retry: false,
    // the form is filled once, from a kept answer it would write old values back
    gcTime: 0,
  });
}

/** asked afresh each time: a workout may have just been written in the journal */
export function useDayWorkouts(date: string, enabled: boolean) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("gym", "day-workouts", date),
    queryFn: () => api.get("/gym/day-workouts", DayWorkoutsSchema, { date }),
    enabled,
    gcTime: 0,
  });
}
