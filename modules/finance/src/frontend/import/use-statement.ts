import { useState } from "react";
import type { PreviewBody } from "../../shared/input.ts";
import { MAX_FILE_BYTES } from "../../shared/limits.ts";
import { usePreview } from "../api/use-readers.ts";
import { base64Of } from "../common/base64.ts";

type Options = Pick<PreviewBody, "mapping" | "unsigned">;

/** the file being looked at and what the hub read of it; the file is sent again when the reading changes */
export function useStatement(accountId: string) {
  const reader = usePreview();
  const [file, setFile] = useState<{ name: string; data: string } | null>(null);
  const [options, setOptions] = useState<Options>({});
  const [tooLarge, setTooLarge] = useState(false);

  const send = async (of: { name: string; data: string }, with_: Options): Promise<void> => {
    setOptions(with_);
    // a refusal stays in the mutation and is worded in the window
    await reader
      .mutateAsync({ fileName: of.name.slice(-200), data: of.data, accountId, ...with_ })
      .catch(() => null);
  };

  return {
    fileName: file?.name,
    preview: reader.data,
    error: reader.error,
    reading: reader.isPending,
    tooLarge,
    clear(): void {
      reader.reset();
      setFile(null);
      setOptions({});
      setTooLarge(false);
    },
    async open(picked: File): Promise<void> {
      reader.reset();
      setTooLarge(picked.size > MAX_FILE_BYTES);
      if (picked.size > MAX_FILE_BYTES) return setFile(null);
      const next = { name: picked.name, data: await base64Of(picked) };
      setFile(next);
      await send(next, {});
    },
    async read(patch: Options): Promise<void> {
      if (file) await send(file, { ...options, ...patch });
    },
  };
}
