import { useLastOpened, useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import { EntryDialog } from "./EntryDialog.tsx";
import { useEntry } from "./use-entry.ts";
import type { Project } from "./work-api.ts";

/** What the window shows: a new entry, or the one of an address */
export type Opened = { kind: "new" } | { kind: "entry"; id: string };

export function EntryWindow({
  opened,
  projects,
  now,
  onClose,
}: {
  opened: Opened | null;
  projects: readonly Project[];
  now: string;
  onClose: () => void;
}) {
  const t = useT();
  const shown = useLastOpened(opened);
  const id = shown?.value.kind === "entry" ? shown.value.id : undefined;
  const entry = useEntry(id);
  const [read, setRead] = useState<number>();
  if (shown && entry.isSuccess && read !== shown.opening) setRead(shown.opening);
  if (!shown) return null;
  // the read fails right after a delete too, and the window that showed the entry leaves by itself
  const lost = entry.isError && read !== shown.opening;
  // an address of an entry that is gone, or is not the owner's, says so
  if (id !== undefined && (lost || !entry.data))
    return lost && opened ? (
      <p role="alert" className="text-muted-foreground text-sm">
        {t("entry.notFound")}
      </p>
    ) : null;
  return (
    <EntryDialog
      key={shown.opening}
      open={opened !== null}
      entry={id === undefined ? undefined : entry.data}
      projects={projects}
      now={now}
      onClose={onClose}
    />
  );
}
