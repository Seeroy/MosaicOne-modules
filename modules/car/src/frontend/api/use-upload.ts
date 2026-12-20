import { useT, useToast } from "@mosaic/sdk/frontend";
import { MAX_FILE_BYTES } from "../../shared/limits.ts";
import { base64Of } from "../common/base64.ts";
import { useQuickSave } from "./use-save.ts";

/** sends a picked file with what it belongs to */
export function useUpload(path: string, owner: Record<string, string>) {
  const t = useT();
  const toast = useToast();
  const { busy, run } = useQuickSave(path);
  const send = async (file: File): Promise<void> => {
    if (file.size > MAX_FILE_BYTES) {
      toast.show(t("errors.CAR_FILE_TOO_LARGE.explanation"));
      return;
    }
    try {
      run({ ...owner, name: file.name, mime: file.type, data: await base64Of(file) });
    } catch (error: unknown) {
      toast.fail(error);
    }
  };
  return { busy, pick: ([file]: readonly File[]) => void (file && send(file)) };
}
