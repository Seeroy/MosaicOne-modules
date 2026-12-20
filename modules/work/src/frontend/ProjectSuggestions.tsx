import type { Project } from "./work-api.ts";

/** The names a project field completes; a name that is not among them makes a new project */
export function ProjectSuggestions({ id, projects }: { id: string; projects: readonly Project[] }) {
  return (
    <datalist id={id}>
      {projects
        .filter((project) => !project.archived)
        .map((project) => (
          <option key={project.id} value={project.name} />
        ))}
    </datalist>
  );
}
