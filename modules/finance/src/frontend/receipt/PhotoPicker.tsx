import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Camera } from "@phosphor-icons/react";
import { useRef } from "react";

export function PhotoPicker({ busy, onPhoto }: { busy: boolean; onPhoto: (file: File) => void }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        variant="primary"
        size="lg"
        loading={busy}
        onClick={() => input.current?.click()}
        className="w-full"
      >
        <Camera weight="duotone" aria-hidden="true" />
        {t(busy ? "receipt.reading" : "receipt.photo")}
      </Button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onPhoto(file);
        }}
      />
    </>
  );
}
