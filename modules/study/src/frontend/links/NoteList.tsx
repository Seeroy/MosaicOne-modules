import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Note } from "@phosphor-icons/react";
import type { NoteView } from "../../shared/contract.ts";

export function NoteList({
  notes,
  dirty = false,
}: {
  notes: readonly NoteView[];
  dirty?: boolean;
}) {
  const t = useT();
  const navigate = useNavigate();
  if (notes.length === 0) return <p className="text-meta text-xs">{t("notes.empty")}</p>;
  return (
    <ul className="flex flex-col gap-1">
      {notes.map((note) => (
        <li key={note.id} className="min-w-0">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start"
            disabled={dirty || note.path === null}
            onClick={() => note.path && navigate(note.path)}
          >
            <Note weight="duotone" aria-hidden="true" />
            <span className="truncate">{note.title}</span>
            {note.archived && <span className="text-meta text-xs">{t("notes.archived")}</span>}
          </Button>
        </li>
      ))}
    </ul>
  );
}
