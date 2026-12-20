import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Paperclip, Trash } from "@phosphor-icons/react";
import type { FileView } from "../../shared/contract.ts";
import { useQuickSave } from "../api/use-save.ts";
import { useUpload } from "../api/use-upload.ts";
import { FilePick } from "./FilePick.tsx";

/** the files kept on one thing, the way to open each and to add or take one away */
export function AttachedFiles({
  id,
  files,
  title,
  upload: path,
}: {
  id: string;
  files: readonly FileView[];
  title: string;
  /** the route that takes a file for this kind of thing */
  upload: string;
}) {
  const t = useT();
  const upload = useUpload(path, { id });
  const remove = useQuickSave("/file/remove");
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-[13px] font-medium">{title}</h3>
      <ul className="flex flex-col gap-1">
        {files.map((file) => (
          <li key={file.id} className="flex items-center gap-2 text-sm">
            <a
              href={file.path}
              target="_blank"
              rel="noreferrer"
              className="text-accent-text min-w-0 flex-1 truncate underline-offset-2 hover:underline"
            >
              {file.name}
            </a>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("files.remove", { name: file.name })}
              disabled={remove.busy}
              onClick={() => remove.run({ fileId: file.id })}
            >
              <Trash />
            </Button>
          </li>
        ))}
      </ul>
      <div>
        <FilePick
          label={t("files.add")}
          icon={Paperclip}
          accept="image/jpeg,image/png,image/webp,application/pdf"
          loading={upload.busy}
          onFiles={upload.pick}
        />
        <p className="text-meta pt-1 text-xs">{t("files.limit")}</p>
      </div>
    </section>
  );
}
