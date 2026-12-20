import { useModuleApi, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { useQuery } from "@tanstack/react-query";
import {
  AgendaSchema,
  ItemSchema,
  ScheduleSchema,
  SubjectDetailSchema,
  SubjectsSchema,
} from "../../shared/contract.ts";

// the hub tells open pages about writes, this only covers midnight and a changed calendar
const REFRESH_MS = 60_000;

export function useAgenda() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("agenda"),
    queryFn: () => api.get("/agenda", AgendaSchema),
    refetchInterval: REFRESH_MS,
  });
}

export function useSubjects() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("subjects"),
    queryFn: () => api.get("/subjects", SubjectsSchema),
    refetchInterval: REFRESH_MS,
  });
}

export function useSubjectDetail(id: string) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("subject", id),
    queryFn: () => api.get("/subject", SubjectDetailSchema, { id }),
    retry: false,
  });
}

/** the homework or lab a link points at */
export function useItem(id: string | undefined) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("item", id ?? ""),
    queryFn: () => api.get("/item", ItemSchema, { id: id ?? "" }),
    enabled: id !== undefined,
    // the form starts from what is read, so an old answer would be saved over newer values
    gcTime: 0,
    retry: false,
  });
}

export function useSchedule() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("schedule"),
    queryFn: () => api.get("/schedule", ScheduleSchema),
    refetchInterval: REFRESH_MS,
  });
}
