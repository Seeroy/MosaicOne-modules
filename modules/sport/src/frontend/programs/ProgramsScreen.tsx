import { type ScreenProps, useLastOpened, useLinkedItem, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { usePrograms } from "../api/use-sport.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { MissingNotice } from "../common/MissingNotice.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { ProgramDialog } from "./ProgramDialog.tsx";
import { ProgramGrid } from "./ProgramGrid.tsx";

const BASE = "/m/sport/programs";

/** `/m/sport/programs`; with an id the programme is open over the list */
export function ProgramsScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const programs = usePrograms();
  const linked = useLinkedItem(BASE, params?.["id"]);
  const [adding, setAdding] = useState(false);
  const data = programs.data;
  const target = adding ? "new" : (linked.id ?? null);
  const shown = useLastOpened(target);
  const found = data?.programs.find((program) => program.id === shown?.value);
  const gone = data !== undefined && linked.id !== undefined && !found && !adding;

  return (
    <Page>
      <PageHeader
        title={t("program.screen")}
        subtitle={t("program.subtitle")}
        actions={
          <Button variant="primary" disabled={!data} onClick={() => setAdding(true)}>
            <Plus weight="bold" aria-hidden="true" />
            {t("program.add")}
          </Button>
        }
      />
      {programs.isError && !data && (
        <LoadFailure error={programs.error} back={BASE} onRetry={() => void programs.refetch()} />
      )}
      {!data && !programs.isError && <Skeleton label={t("loading")} rows={1} />}
      {gone && <MissingNotice onBack={linked.close} />}
      {data && <ProgramGrid programs={data.programs} onOpen={linked.open} />}
      {data && shown && (shown.value === "new" || found) && (
        <ProgramDialog
          key={shown.opening}
          open={target !== null}
          program={found}
          today={data.today}
          onClose={() => (adding ? setAdding(false) : linked.close())}
        />
      )}
    </Page>
  );
}
