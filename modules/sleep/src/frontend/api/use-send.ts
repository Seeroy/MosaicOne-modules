import { useModuleApi, useModuleQueryKey, useT, useToast } from "@mosaic/sdk/frontend";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DoneSchema } from "../../shared/contract.ts";
import { useFailure } from "../common/use-failure.ts";

export interface Write {
  method: "POST" | "PUT" | "DELETE";
  path: string;
  body?: unknown;
  query?: Record<string, string>;
  /** the key of a word for the toast, none when the change shows where it was made */
  done?: string;
}

/** a write through a route of the module: it answers with a toast and everything is read again */
export function useSend() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  const client = useQueryClient();
  const toast = useToast();
  const fail = useFailure();
  const t = useT();
  const [running, setRunning] = useState(0);

  const send = async ({ method, path, body, query, done }: Write): Promise<boolean> => {
    setRunning((count) => count + 1);
    try {
      await api.send(method, path, DoneSchema, {
        ...(body !== undefined && { body }),
        ...(query && { query }),
      });
      await client.invalidateQueries({ queryKey: key() });
      if (done) toast.show(t(done));
      return true;
    } catch (error: unknown) {
      fail(error);
      return false;
    } finally {
      setRunning((count) => count - 1);
    }
  };

  return { send, busy: running > 0 };
}
