import { RelatedRecords, useLastOpened, useT } from "@mosaic/sdk/frontend";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@mosaic/ui/components/ui/dialog";
import type { Project } from "./work-api.ts";

/** The window over a project of an address or of a pressed row: what is linked to it */
export function ProjectWindow({
  id,
  projects,
  onClose,
}: {
  id: string | undefined;
  projects: readonly Project[];
  onClose: () => void;
}) {
  const t = useT();
  const shown = useLastOpened(id ?? null);
  if (!shown) return null;
  const project = projects.find((item) => item.id === shown.value);
  return (
    <Dialog open={id !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg" tall>
        <DialogHeader>
          <DialogTitle>{project?.name ?? t("project.title")}</DialogTitle>
        </DialogHeader>
        <p className="text-muted-foreground text-sm">
          {project ? t("project.hint") : t("project.gone")}
        </p>
        {project && <RelatedRecords entity="project" id={project.id} />}
      </DialogContent>
    </Dialog>
  );
}
