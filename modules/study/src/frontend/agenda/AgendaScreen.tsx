import { type ScreenProps, useLinkedItem, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { useAgenda } from "../api/use-study.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { HomeworkDialog } from "../items/HomeworkDialog.tsx";
import { ItemWindow } from "../items/ItemWindow.tsx";
import { AgendaBoard } from "./AgendaBoard.tsx";

/** The screen at `/m/study`; `/m/study/<id>` opens a homework or a lab over it */
export function AgendaScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const agenda = useAgenda();
  const linked = useLinkedItem("/m/study", params?.["id"]);
  const [adding, setAdding] = useState(false);
  const data = agenda.data;

  return (
    <Page>
      <PageHeader
        title={t("agenda.title")}
        subtitle={t("agenda.subtitle")}
        actions={
          <div data-tour="study.add">
            <Button variant="primary" disabled={!data} onClick={() => setAdding(true)}>
              <Plus weight="bold" aria-hidden="true" />
              {t("homework.add")}
            </Button>
          </div>
        }
      />
      {agenda.isError && !data && (
        <LoadFailure error={agenda.error} onRetry={() => void agenda.refetch()} />
      )}
      {data ? (
        <AgendaBoard agenda={data} onOpen={linked.open} />
      ) : (
        !agenda.isError && <Skeleton label={t("loading")} />
      )}
      {data && adding && (
        <HomeworkDialog
          open
          homework={undefined}
          subjects={data.subjects}
          today={data.today}
          onClose={() => setAdding(false)}
        />
      )}
      <ItemWindow id={linked.id} onClose={linked.close} />
    </Page>
  );
}
