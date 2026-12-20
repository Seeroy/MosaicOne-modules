import { useState } from "react";
import { patched, withLines } from "./derive.ts";
import type { DraftPatch, RecordDraft } from "./draft.ts";
import type { ItemDraft } from "./items.ts";

/** a record being typed: its fields, the lines of a work order and whether anything was changed */
export function useRecordDraft(start: () => { draft: RecordDraft; items: ItemDraft[] }) {
  const [base] = useState(start);
  const [state, setState] = useState(base);
  const [touched, setTouched] = useState<Partial<Record<keyof RecordDraft, true>>>({});
  return {
    base,
    draft: state.draft,
    items: state.items,
    dirty: JSON.stringify(state) !== JSON.stringify(base),
    /** fields the owner has changed, even back to empty */
    touched,
    set: (patch: DraftPatch) => {
      setTouched((current) => ({
        ...current,
        ...Object.fromEntries(Object.keys(patch).map((name) => [name, true])),
      }));
      setState((current) => ({ ...current, draft: patched(current.draft, patch) }));
    },
    setItems: (items: ItemDraft[]) =>
      setState((current) => ({ draft: withLines(current.draft, items), items })),
  };
}
