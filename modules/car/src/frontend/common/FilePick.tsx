import { Button } from "@mosaic/ui/components/ui/button";
import type { Icon } from "@phosphor-icons/react";
import { useRef } from "react";

/** A button that opens the file chooser of the device */
export function FilePick({
  label,
  icon: IconComponent,
  accept,
  multiple = false,
  loading = false,
  onFiles,
}: {
  label: string;
  icon: Icon;
  accept: string;
  multiple?: boolean;
  loading?: boolean;
  onFiles: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button variant="outline" loading={loading} onClick={() => input.current?.click()}>
        <IconComponent weight="duotone" aria-hidden="true" />
        {label}
      </Button>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          if (files.length > 0) onFiles(files);
        }}
      />
    </>
  );
}
