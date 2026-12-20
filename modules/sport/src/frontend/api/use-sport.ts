import { useModuleApi, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ExerciseDetailSchema,
  JournalSchema,
  ProgramsSchema,
  ProgressSchema,
  ProposalSchema,
  WorkoutDetailSchema,
} from "../../shared/contract.ts";

// the hub tells open pages about writes, this only covers midnight and a lost stream
const REFRESH_MS = 60_000;

export function useJournal(week: string | undefined, shown: number) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("journal", week ?? "now", shown),
    queryFn: () =>
      api.get("/journal", JournalSchema, { shown: String(shown), ...(week && { week }) }),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export function useWorkout(id: string | undefined) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("workout", id ?? ""),
    queryFn: () => api.get("/workout", WorkoutDetailSchema, { id: id ?? "" }),
    enabled: id !== undefined,
    retry: false,
    // the form is filled once, from a kept answer it would write old values back
    gcTime: 0,
  });
}

export function useProgress() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("progress"),
    queryFn: () => api.get("/progress", ProgressSchema),
    refetchInterval: REFRESH_MS,
  });
}

export function useExercise(id: string) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("exercise", id),
    queryFn: () => api.get("/exercise", ExerciseDetailSchema, { id }),
    retry: false,
  });
}

export function usePrograms() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("programs"),
    queryFn: () => api.get("/programs", ProgramsSchema),
    refetchInterval: REFRESH_MS,
  });
}

/** asked afresh each time the window opens: the calendar may have changed since */
export function useProposal(open: boolean) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  return useQuery({
    queryKey: key("proposal"),
    queryFn: () => api.get("/week-proposal", ProposalSchema),
    enabled: open,
    gcTime: 0,
  });
}
