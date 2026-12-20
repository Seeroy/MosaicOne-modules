import type { LabView } from "../../shared/contract.ts";
import type { LabStatus } from "../../shared/states.ts";

export interface LabDraft {
  title: string;
  status: LabStatus;
  /** empty while there is no deadline */
  due: string;
  note: string;
}

export const labDraft = (lab: LabView): LabDraft => ({
  title: lab.title,
  status: lab.status,
  due: lab.dueOn ?? "",
  note: lab.note,
});

export const isLabChanged = (base: LabDraft, draft: LabDraft): boolean =>
  JSON.stringify(base) !== JSON.stringify(draft);

/** only what was changed, so a status moved elsewhere meanwhile is not put back */
export const labInput = (base: LabDraft, draft: LabDraft): Record<string, unknown> => ({
  ...(draft.title !== base.title && { title: draft.title.trim() }),
  ...(draft.status !== base.status && { status: draft.status }),
  ...(draft.due !== base.due && { due: draft.due === "" ? null : draft.due }),
  ...(draft.note !== base.note && { note: draft.note }),
});
