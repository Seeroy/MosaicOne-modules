import { useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import { type ReactNode, useEffect, useState } from "react";

const pictures = (files: FileList | null | undefined): File[] =>
  [...(files ?? [])].filter((file) => file.type.startsWith("image/"));

/** photos may be dropped anywhere on the screen, or pasted from the clipboard */
export function DropArea({
  onFiles,
  children,
}: {
  onFiles: (files: readonly File[]) => void;
  children: ReactNode;
}) {
  const t = useT();
  const [over, setOver] = useState(false);
  // a paste with nothing focused lands on the page, not on this box
  useEffect(() => {
    const paste = (event: ClipboardEvent): void => {
      if (event.target instanceof Element && event.target.closest('[role="dialog"]')) return;
      const found = pictures(event.clipboardData?.files);
      if (found.length > 0) onFiles(found);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [onFiles]);
  return (
    <div
      className={cn(
        "rounded-card flex flex-col gap-6 outline-2 outline-offset-8 outline-transparent outline-dashed",
        over && "outline-ring",
      )}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) setOver(false);
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setOver(false);
        const found = pictures(event.dataTransfer.files);
        if (found.length > 0) onFiles(found);
      }}
    >
      {over && (
        <p role="status" className="text-accent-text text-center text-sm font-medium">
          {t("photo.drop")}
        </p>
      )}
      {children}
    </div>
  );
}
