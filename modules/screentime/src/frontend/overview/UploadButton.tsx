import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { UploadSimple } from "@phosphor-icons/react";
import { useRef } from "react";
import { IMAGE_TYPES } from "../../shared/kinds.ts";

export function UploadButton({
  sending,
  onFiles,
}: {
  sending: boolean;
  onFiles: (files: readonly File[]) => void;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button variant="primary" loading={sending} onClick={() => input.current?.click()}>
        <UploadSimple weight="bold" aria-hidden="true" />
        {t("upload.button")}
      </Button>
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        multiple
        hidden
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />
    </>
  );
}
