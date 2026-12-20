import { useLocale, useT } from "@mosaic/sdk/frontend";
import { EditorDialog, editorTitle } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { CalendarPlus } from "@phosphor-icons/react";
import { useState } from "react";
import { useSportAction } from "../api/use-sport-action.ts";
import { useProposal } from "../api/use-sport.ts";
import { dayText } from "../common/dates.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { PlanList } from "./PlanList.tsx";
import { PlanNotes } from "./PlanNotes.tsx";

const keyOf = (session: { date: string; title: string }): string =>
  `${session.date}/${session.title}`;

/** The week offered from the calendar and the programme; nothing is written until saved */
export function PlanDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const locale = useLocale();
  const proposal = useProposal(open);
  const { act, busy } = useSportAction();
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const data = proposal.data;
  const sessions = (data?.sessions ?? []).filter((session) => !left.has(keyOf(session)));
  const save = async (): Promise<void> => {
    if (await act("sport.accept_week", { sessions })) onClose();
  };
  return (
    <EditorDialog
      open={open}
      onClose={onClose}
      mark={
        <EditorMark>
          <CalendarPlus weight="duotone" />
        </EditorMark>
      }
      label={t("plan.label")}
      dirty={false}
      saving={busy}
      canSave={sessions.length > 0}
      onSave={() => void save()}
    >
      <p className={editorTitle}>
        {data ? t("plan.from", { date: dayText(data.from, locale) }) : t("plan.title")}
      </p>
      {proposal.isError && (
        <LoadFailure
          error={proposal.error}
          back="/m/sport"
          onRetry={() => void proposal.refetch()}
        />
      )}
      {!data && !proposal.isError && <Skeleton label={t("loading")} rows={1} />}
      {data && (
        <>
          <p className="text-muted-foreground text-sm">
            {data.program ? t("plan.byProgram", { name: data.program }) : t("plan.free")}
          </p>
          {sessions.length === 0 ? (
            <p className="text-sm">{t("plan.nothing")}</p>
          ) : (
            <PlanList
              sessions={sessions}
              onRemove={(index) => {
                const found = sessions[index];
                if (found) setLeft(new Set([...left, keyOf(found)]));
              }}
            />
          )}
          <PlanNotes proposal={data} />
        </>
      )}
    </EditorDialog>
  );
}
