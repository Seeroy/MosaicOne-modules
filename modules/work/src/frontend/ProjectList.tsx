import { useT } from "@mosaic/sdk/frontend";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import { Card } from "@mosaic/ui/components/ui/card";
import { ProjectRow } from "./ProjectRow.tsx";
import type { Project } from "./work-api.ts";

/** Renaming and archiving, folded away: a project is made by naming it at the timer or in an entry */
export function ProjectList({
  projects,
  onOpen,
}: {
  projects: readonly Project[];
  onOpen: (id: string) => void;
}) {
  const t = useT();
  if (projects.length === 0) return null;
  return (
    <Card className="p-[18px]">
      <Disclosure title={t("projects.title", { n: projects.length })} className="text-sm">
        <ul className="mt-2 flex flex-col">
          {projects.map((project) => (
            <li key={project.id}>
              <ProjectRow project={project} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      </Disclosure>
    </Card>
  );
}
