import { ModuleApiError, useModuleApi, useModuleQueryKey, useToast } from "@mosaic/sdk/frontend";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorBodySchema } from "../../shared/contract.ts";
import type { ErrorCode } from "../../shared/errors.ts";
import { MAX_FILE_BYTES } from "../../shared/limits.ts";
import type { FileRole } from "../../shared/states.ts";
import { sendFile } from "./send-file.ts";

export function useUpload(target: string, role: FileRole) {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  const client = useQueryClient();
  const toast = useToast();
  const [progress, setProgress] = useState<number | null>(null);
  const [failure, setFailure] = useState<ErrorCode | null>(null);

  const upload = async (files: readonly File[]): Promise<void> => {
    setFailure(null);
    try {
      for (const file of files) {
        if (file.size > MAX_FILE_BYTES) {
          setFailure("STUDY_FILE_TOO_LARGE");
          continue;
        }
        setProgress(0);
        await sendFile(api, file, { target, role }, setProgress);
      }
    } catch (error: unknown) {
      const body = error instanceof ModuleApiError ? error.body : undefined;
      const code = ErrorBodySchema.safeParse(body).data?.code;
      // an error of the hub, such as a missing grant, has its own words there
      if (code) setFailure(code);
      else toast.fail(error);
    } finally {
      setProgress(null);
      await client.invalidateQueries({ queryKey: key() });
    }
  };

  return { upload, progress, failure };
}
