import type { SubjectDetail } from "../../shared/contract.ts";

export interface SubjectDraft {
  name: string;
  teacher: string;
  /** other names, separated by commas */
  aliases: string;
  archived: boolean;
}

export const subjectDraft = (subject: SubjectDetail["subject"] | undefined): SubjectDraft => ({
  name: subject?.name ?? "",
  teacher: subject?.teacher ?? "",
  aliases: subject?.aliases.join(", ") ?? "",
  archived: subject?.archived ?? false,
});

export const isSubjectChanged = (base: SubjectDraft, draft: SubjectDraft): boolean =>
  JSON.stringify(base) !== JSON.stringify(draft);

/** only what was changed: a new subject may turn out to be one there is, which keeps the rest */
export const subjectInput = (
  base: SubjectDraft,
  draft: SubjectDraft,
): Record<string, unknown> & { name: string } => ({
  name: draft.name.trim(),
  ...(draft.teacher !== base.teacher && { teacher: draft.teacher.trim() }),
  ...(draft.aliases !== base.aliases && {
    aliases: draft.aliases
      .split(",")
      .map((alias) => alias.trim())
      .filter((alias) => alias !== ""),
  }),
  ...(draft.archived !== base.archived && { archived: draft.archived }),
});
