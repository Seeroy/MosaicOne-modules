import { RelatedRecords, useT } from "@mosaic/sdk/frontend";
import { EditorDialog, editorTitle } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Button } from "@mosaic/ui/components/ui/button";
import { Textarea } from "@mosaic/ui/components/ui/textarea";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Infinity as Endless, Ticket, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { MembershipView } from "../../../shared/gym/contract.ts";
import { MAX_CLUB, MAX_VISIT_NOTE } from "../../../shared/gym/limits.ts";
import { MEMBERSHIP_KINDS } from "../../../shared/gym/states.ts";
import { useSportAction } from "../../api/use-sport-action.ts";
import { Field } from "../../common/Field.tsx";
import {
  draftOf,
  inputOf,
  isChanged,
  type MembershipDraft,
  problemOf,
} from "./membership-draft.ts";
import { TermFields } from "./TermFields.tsx";

const KIND_ICON = { visits: Ticket, unlimited: Endless };

export function MembershipDialog({
  open,
  membership,
  today,
  onClose,
}: {
  open: boolean;
  /** undefined for a new one */
  membership: MembershipView | undefined;
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const { act, busy } = useSportAction();
  const [base] = useState(() => draftOf(membership, today));
  const [draft, setDraft] = useState(base);
  const set = (patch: Partial<MembershipDraft>): void => setDraft({ ...draft, ...patch });
  const charged = membership ? membership.used - membership.usedBefore : 0;
  const problem = problemOf(draft, charged);
  const changed = isChanged(base, draft);
  const fresh = membership === undefined;

  const save = async (): Promise<void> => {
    const input = { ...inputOf(draft), ...(membership && { id: membership.id }) };
    if (await act("sport.save_membership", input)) onClose();
  };
  const remove = async (id: string): Promise<void> => {
    if (await act("sport.remove_membership", { id })) onClose();
  };

  return (
    <EditorDialog
      open={open}
      name={draft.club || undefined}
      onClose={onClose}
      mark={
        <EditorMark>
          <Ticket weight="duotone" />
        </EditorMark>
      }
      label={fresh ? t("gym.pass.new") : t("gym.pass.title")}
      dirty={changed}
      saving={busy}
      canSave={problem === null && (fresh || changed)}
      onSave={() => void save()}
      actions={
        membership && (
          <Tooltip content={t("gym.pass.delete")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("gym.pass.delete")}
              disabled={busy}
              // the hub asks before anything is deleted
              onClick={() => void remove(membership.id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      <input
        value={draft.club}
        maxLength={MAX_CLUB}
        placeholder={t("gym.fields.club")}
        aria-label={t("gym.fields.club")}
        onChange={(event) => set({ club: event.target.value })}
        className={editorTitle}
      />
      <Segmented
        label={t("gym.fields.kind")}
        value={draft.kind}
        onChange={(kind) => set({ kind })}
        options={MEMBERSHIP_KINDS.map((kind) => ({
          value: kind,
          label: t(`gym.kind.${kind}`),
          icon: KIND_ICON[kind],
        }))}
      />
      {draft.kind === "visits" && (
        <div className="flex flex-wrap gap-3">
          <Field
            inputMode="numeric"
            label={t("gym.fields.visits")}
            value={draft.visits}
            onChange={(visits) => set({ visits })}
          />
          <Field
            inputMode="numeric"
            label={t("gym.fields.usedBefore")}
            value={draft.usedBefore}
            placeholder="0"
            onChange={(usedBefore) => set({ usedBefore })}
          />
        </div>
      )}
      <TermFields draft={draft} onChange={set} />
      <Textarea
        value={draft.note}
        maxLength={MAX_VISIT_NOTE}
        placeholder={t("gym.fields.note")}
        aria-label={t("gym.fields.note")}
        onChange={(event) => set({ note: event.target.value })}
      />
      {problem && (changed || (fresh && problem !== "club")) && (
        <p role="alert" className="text-danger text-[13px]">
          {t(`gym.problems.${problem}`)}
        </p>
      )}
      {membership && <RelatedRecords entity="membership" id={membership.id} />}
    </EditorDialog>
  );
}
