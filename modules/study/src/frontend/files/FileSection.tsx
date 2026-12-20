import { useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";
import { Button } from "@mosaic/ui/components/ui/button";
import { Progress } from "@mosaic/ui/components/ui/progress";
import { Paperclip } from "@phosphor-icons/react";
import { type DragEvent, useRef, useState } from "react";
import { cn } from "@mosaic/ui/lib/utils";
import type { FileView } from "../../shared/contract.ts";
import type { FileRole } from "../../shared/states.ts";
import { FileRow } from "./FileRow.tsx";
import { useUpload } from "./use-upload.ts";

/** The files of one place, with a button to add more; files can be dropped on it */
export function FileSection({
  target,
  role,
  files,
  title,
}: {
  target: string;
  role: FileRole;
  files: readonly FileView[];
  title?: string;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const { upload, progress, failure } = useUpload(target, role);
  const [over, setOver] = useState(false);
  const label = title ?? t("files.title");

  const dragged = (event: DragEvent, inside: boolean): void => {
    event.preventDefault();
    setOver(inside);
  };

  return (
    <section
      aria-label={label}
      onDragOver={(event) => dragged(event, true)}
      onDragLeave={(event) => dragged(event, false)}
      onDrop={(event) => {
        dragged(event, false);
        void upload([...event.dataTransfer.files]);
      }}
      className={cn(
        "rounded-control flex flex-col gap-2 border border-dashed p-3",
        over ? "border-primary bg-accent-soft" : "border-border",
      )}
    >
      <div className="flex items-center gap-2">
        <h3 className="text-muted-foreground mr-auto text-xs font-medium">{label}</h3>
        <Button
          variant="outline"
          size="sm"
          loading={progress !== null}
          onClick={() => input.current?.click()}
        >
          <Paperclip aria-hidden="true" />
          {t("files.add")}
        </Button>
        <input
          ref={input}
          type="file"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            void upload([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
      </div>
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {files.map((file) => (
            <FileRow key={file.id} file={file} />
          ))}
        </ul>
      )}
      {progress !== null && (
        <Progress value={Math.round(progress * 100)} aria-label={t("files.sending")} />
      )}
      {failure && (
        <ErrorNotice
          title={t(`errors.${failure}.title`)}
          explanation={t(`errors.${failure}.explanation`)}
          hint={t(`errors.${failure}.action`)}
        />
      )}
    </section>
  );
}
