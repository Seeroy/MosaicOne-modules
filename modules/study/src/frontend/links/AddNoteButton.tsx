import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { NotePencil } from "@phosphor-icons/react";
import { useTakeNote } from "./use-take-note.ts";

export function AddNoteButton({ target, dirty = false }: { target: string; dirty?: boolean }) {
  const t = useT();
  const { take, busy } = useTakeNote();
  return (
    <Button variant="outline" size="sm" disabled={busy || dirty} onClick={() => void take(target)}>
      <NotePencil weight="duotone" aria-hidden="true" />
      {t("notes.add")}
    </Button>
  );
}
