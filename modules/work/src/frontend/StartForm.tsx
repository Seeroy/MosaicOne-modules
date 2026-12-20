import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Play } from "@phosphor-icons/react";
import { type FormEvent, useId, useState } from "react";
import { ProjectSuggestions } from "./ProjectSuggestions.tsx";
import type { Project } from "./work-api.ts";

/** Starting the timer: a project and a note, both may stay empty */
export function StartForm({
  projects,
  busy,
  onStart,
}: {
  projects: readonly Project[];
  busy: boolean;
  onStart: (input: { project?: string; note?: string }) => void;
}) {
  const t = useT();
  const listId = useId();
  const [project, setProject] = useState("");
  const [note, setNote] = useState("");

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const name = project.trim();
    const words = note.trim();
    onStart({ ...(name && { project: name }), ...(words && { note: words }) });
  };

  return (
    <form onSubmit={submit} className="flex flex-wrap gap-2">
      <Input
        value={project}
        onChange={(event) => setProject(event.target.value)}
        list={listId}
        maxLength={100}
        placeholder={t("fields.project")}
        aria-label={t("fields.project")}
        className="min-w-36 flex-1"
      />
      <ProjectSuggestions id={listId} projects={projects} />
      <Input
        value={note}
        onChange={(event) => setNote(event.target.value)}
        maxLength={1000}
        placeholder={t("fields.note")}
        aria-label={t("fields.note")}
        className="min-w-48 flex-[2]"
      />
      <Button type="submit" variant="primary" disabled={busy}>
        <Play weight="fill" aria-hidden="true" />
        {t("timer.start")}
      </Button>
    </form>
  );
}
