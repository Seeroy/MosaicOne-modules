import { useModuleApi, useModuleQueryKey, useT, useToast } from "@mosaic/sdk/frontend";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CreatedSchema, type UploadBody } from "../../shared/contract.ts";
import { MAX_IMAGES } from "../../shared/limits.ts";
import { useFailure } from "../common/use-failure.ts";
import { base64Of } from "./read-picture.ts";

/** sends pictures to be read; the answer comes later, into the list of waiting ones */
export function useUpload() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  const client = useQueryClient();
  const toast = useToast();
  const fail = useFailure();
  const t = useT();
  const [sending, setSending] = useState(false);

  const upload = async (files: readonly File[], date: string | undefined): Promise<void> => {
    if (files.length === 0 || sending) return;
    if (files.length > MAX_IMAGES) {
      toast.show(t("upload.tooMany", { n: MAX_IMAGES }));
      return;
    }
    setSending(true);
    try {
      const images = await Promise.all(files.map(base64Of));
      const body: UploadBody = { images, ...(date && { date }) };
      await api.send("POST", "/screenshots", CreatedSchema, { body });
      await client.invalidateQueries({ queryKey: key() });
      toast.show(t("upload.sent"));
    } catch (error: unknown) {
      fail(error);
    } finally {
      setSending(false);
    }
  };

  return { upload, sending };
}
