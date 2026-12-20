import { useModuleApi, useModuleQueryKey, useToast } from "@mosaic/sdk/frontend";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { z } from "zod";
import { Saved } from "../../shared/contract.ts";

/** a question that carries a body, nothing is changed by it */
export function useAsk<Schema extends z.ZodType>(path: string, answer: Schema) {
  const api = useModuleApi();
  return useMutation({
    mutationFn: (body: unknown) => api.send("POST", path, answer, { body }),
  });
}

/** A write of a form: everything of the module is read again after it */
export function useSave(path: string) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => api.send("POST", path, Saved, { body }),
    onSuccess: () => client.invalidateQueries({ queryKey: key() }),
  });
}

/** the same for a button without a form, a failure is told by a toast */
export function useQuickSave(path: string) {
  const save = useSave(path);
  const toast = useToast();
  return {
    busy: save.isPending,
    run: (body: unknown) => save.mutate(body, { onError: (error) => toast.fail(error) }),
  };
}
