import { useLocale, useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Snowflake } from "@phosphor-icons/react";
import { useState } from "react";
import type { MembershipView } from "../../../shared/gym/contract.ts";
import { daysText } from "../../../shared/gym/format.ts";
import { useSportAction } from "../../api/use-sport-action.ts";
import { Field } from "../../common/Field.tsx";
import { addedDays, type FreezeDraft, freezeProblem } from "./freeze-draft.ts";

export function FreezeDialog({
  open,
  membership,
  today,
  onClose,
}: {
  open: boolean;
  membership: MembershipView;
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { act, busy } = useSportAction();
  const [base] = useState<FreezeDraft>(() => ({
    from: today < membership.startsOn ? membership.startsOn : today,
    until: "",
  }));
  const [draft, setDraft] = useState(base);
  const problem = freezeProblem(draft, membership);
  const added = addedDays(draft);

  const save = async (): Promise<void> => {
    const input = {
      id: membership.id,
      from: draft.from,
      ...(draft.until && { until: draft.until }),
    };
    if (await act("sport.freeze_membership", input)) onClose();
  };

  return (
    <EditorDialog
      open={open}
      onClose={onClose}
      mark={
        <EditorMark>
          <Snowflake weight="duotone" />
        </EditorMark>
      }
      label={t("gym.freeze.title")}
      dirty={draft.from !== base.from || draft.until !== base.until}
      saving={busy}
      canSave={problem === null}
      onSave={() => void save()}
    >
      <h2 className="text-2xl font-semibold tracking-tight">{membership.club}</h2>
      <div className="flex flex-wrap gap-3">
        <Field
          type="date"
          label={t("gym.freeze.from")}
          value={draft.from}
          onChange={(from) => setDraft({ ...draft, from })}
          className="min-w-36"
        />
        <Field
          type="date"
          label={t("gym.freeze.until")}
          value={draft.until}
          onChange={(until) => setDraft({ ...draft, until })}
          className="min-w-36"
        />
      </div>
      {problem ? (
        <p role="alert" className="text-danger text-[13px]">
          {t(`gym.freeze.problems.${problem}`)}
        </p>
      ) : (
        <p className="text-muted-foreground text-[13px]">
          {added === null
            ? t("gym.freeze.openEnded")
            : t("gym.freeze.adds", { days: daysText(added, locale) })}
        </p>
      )}
    </EditorDialog>
  );
}
