import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { File as FileIcon, X } from "@phosphor-icons/react";
import type { FileView } from "../../shared/contract.ts";
import { useStudyAction } from "../api/use-study-action.ts";

export function FileRow({ file }: { file: FileView }) {
  const t = useT();
  const navigate = useNavigate();
  const { act, busy } = useStudyAction();
  const detach = t("files.detach", { name: file.name });
  return (
    <li className="bg-surface-warm rounded-small flex max-w-full items-center gap-0.5 pr-0.5">
      <Button
        variant="ghost"
        size="sm"
        className="max-w-60 min-w-0"
        onClick={() => navigate(`/artifacts?open=${file.artifactId}`)}
      >
        <FileIcon weight="duotone" className="text-accent-text" aria-hidden="true" />
        <span className="truncate">{file.name}</span>
      </Button>
      <Tooltip content={detach}>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={detach}
          disabled={busy}
          onClick={() => void act("study.detach_file", { id: file.id })}
        >
          <X />
        </Button>
      </Tooltip>
    </li>
  );
}
