import { useModuleApi, useModuleQueryKey, useT, useToast } from "@mosaic/sdk/frontend";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { SavedSchema, type UploadBody } from "../../shared/contract.ts";
import { base64Of } from "../api/read-picture.ts";
import { useFailure } from "../common/use-failure.ts";

/** sends photos to be read; the answer comes later, into the list of waiting ones */
export function useUpload() {
  const api = useModuleApi();
  const key = useModuleQueryKey();
  const client = useQueryClient();
  const toast = useToast();
  const fail = useFailure();
  const t = useT();
  const [sending, setSending] = useState(false);

  const upload = async (
    files: readonly File[],
    meal: Omit<UploadBody, "images">,
  ): Promise<boolean> => {
    setSending(true);
    try {
      const body: UploadBody = { ...meal, images: await Promise.all(files.map(base64Of)) };
      await api.send("POST", "/photos", SavedSchema, { body });
      await client.invalidateQueries({ queryKey: key() });
      toast.show(t("photo.sent"));
      return true;
    } catch (error: unknown) {
      fail(error);
      return false;
    } finally {
      setSending(false);
    }
  };

  return { upload, sending };
}
