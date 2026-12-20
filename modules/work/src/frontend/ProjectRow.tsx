import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { cn } from "@mosaic/ui/lib/utils";
import { promptDialog } from "@mosaic/ui/modals";
import { Archive, ArrowCounterClockwise, PencilSimple } from "@phosphor-icons/react";
import { useWorkAction } from "./use-work-action.ts";
import type { Project } from "./work-api.ts";

export function ProjectRow({
  project,
  onOpen,
}: {
  project: Project;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const { act, busy } = useWorkAction();
  const rename = async (): Promise<void> => {
    const name = await promptDialog({
      title: t("projects.rename"),
      label: t("projects.name"),
      initialValue: project.name,
    });
    if (name !== null && name !== project.name)
      await act("work.update_project", { project: project.name, name: name.slice(0, 100) });
  };
  const archive = project.archived ? t("projects.restore") : t("projects.archive");
  return (
    <div className="flex min-h-10 items-center gap-2 px-2">
      <button
        type="button"
        onClick={() => onOpen(project.id)}
        className={cn(
          "focus-visible:ring-ring rounded-small min-w-0 flex-1 cursor-pointer truncate text-left text-[13.5px] outline-none focus-visible:ring-2",
          project.archived && "text-meta",
        )}
      >
        {project.name}
        {project.archived && <span className="ml-2 text-xs">{t("projects.archived")}</span>}
      </button>
      <Tooltip content={t("projects.rename")}>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={busy}
          aria-label={`${t("projects.rename")}: ${project.name}`}
          onClick={() => void rename()}
        >
          <PencilSimple />
        </Button>
      </Tooltip>
      <Tooltip content={archive}>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={busy}
          aria-label={`${archive}: ${project.name}`}
          onClick={() =>
            void act("work.update_project", {
              project: project.name,
              archived: !project.archived,
            })
          }
        >
          {project.archived ? <ArrowCounterClockwise /> : <Archive />}
        </Button>
      </Tooltip>
    </div>
  );
}
