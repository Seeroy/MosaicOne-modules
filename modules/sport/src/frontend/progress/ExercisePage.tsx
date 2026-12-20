import { RelatedRecords, useLastOpened, useNavigate, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { ArrowLeft, PencilSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { useExercise } from "../api/use-sport.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { ExerciseDialog } from "./ExerciseDialog.tsx";
import { MetricChart } from "./MetricChart.tsx";
import { RecordGrid } from "./RecordGrid.tsx";
import { SessionHistory } from "./SessionHistory.tsx";

const BASE = "/m/sport/progress";

/** the kind is not repeated under an exercise named after it */
const subtitleOf = (exercise: { name: string; aliases: readonly string[] }, kind: string): string =>
  [kind === exercise.name ? "" : kind, ...exercise.aliases].filter(Boolean).join(" · ");

/** `/m/sport/progress/<id>`: the records, the charts and every session of one exercise */
export function ExercisePage({ id }: { id: string }) {
  const t = useT();
  const navigate = useNavigate();
  const found = useExercise(id);
  const [editing, setEditing] = useState(false);
  const dialog = useLastOpened(editing ? id : null);
  const data = found.data;
  return (
    <Page>
      <Button variant="ghost" size="sm" className="self-start" onClick={() => navigate(BASE)}>
        <ArrowLeft weight="bold" aria-hidden="true" />
        {t("progress.title")}
      </Button>
      {found.isError && !data && (
        <LoadFailure error={found.error} back={BASE} onRetry={() => void found.refetch()} />
      )}
      {!data && !found.isError && <Skeleton label={t("loading")} />}
      {data && (
        <>
          <PageHeader
            title={data.exercise.name}
            subtitle={subtitleOf(data.exercise, t(`kinds.${data.exercise.kind}`))}
            actions={
              <Button variant="outline" onClick={() => setEditing(true)}>
                <PencilSimple weight="duotone" aria-hidden="true" />
                {t("exercise.edit")}
              </Button>
            }
          />
          {data.records.length > 0 && <RecordGrid records={data.records} />}
          <MetricChart series={data.series} />
          <SessionHistory history={data.history} />
          <Card className="p-4 empty:hidden">
            <RelatedRecords entity="exercise" id={id} />
          </Card>
          {dialog && (
            <ExerciseDialog
              key={dialog.opening}
              open={editing}
              detail={data}
              onClose={() => setEditing(false)}
            />
          )}
        </>
      )}
    </Page>
  );
}
