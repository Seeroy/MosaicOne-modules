import { useState } from "react";
import type { EntryDetail } from "../../shared/contract.ts";
import { RecordEdit } from "./RecordEdit.tsx";
import { RecordView } from "./RecordView.tsx";

/** the window of a saved record: what happened, and its form behind the pencil */
export function RecordDialog({ detail, onClose }: { detail: EntryDetail; onClose: () => void }) {
  const [editing, setEditing] = useState(false);
  return editing ? (
    <RecordEdit detail={detail} onDone={() => setEditing(false)} />
  ) : (
    <RecordView detail={detail} onEdit={() => setEditing(true)} onClose={onClose} />
  );
}
