import { type ScreenProps, useLinkedItem, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { PencilSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { useOverview, useScreenshots } from "../api/use-sleep.ts";
import { useUpload } from "../api/use-upload.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import type { Opened } from "../editor/opened.ts";
import { ScreenWindow } from "../editor/ScreenWindow.tsx";
import { DropArea } from "./DropArea.tsx";
import { LastNightCard } from "./LastNightCard.tsx";
import { NightList } from "./NightList.tsx";
import { NoNights } from "./NoNights.tsx";
import { PendingCard } from "./PendingCard.tsx";
import { TonightCard } from "./TonightCard.tsx";
import { UploadButton } from "./UploadButton.tsx";
import { WeekCard } from "./WeekCard.tsx";

/** The screen at `/m/sleep`; `/m/sleep/<id>` opens that night */
export function NightsScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const overview = useOverview();
  const screenshots = useScreenshots();
  const { upload, sending } = useUpload();
  const linked = useLinkedItem("/m/sleep", params?.["id"]);
  const [own, setOwn] = useState<Opened | null>(null);
  const found = overview.data;
  const waiting = screenshots.data?.screenshots ?? [];
  const opened: Opened | null = linked.id ? { kind: "saved", id: linked.id } : own;
  const send = (files: readonly File[]): void => void upload(files, undefined);
  const write = (): void => setOwn({ kind: "new" });
  const close = (): void => {
    setOwn(null);
    linked.close();
  };

  return (
    <Page>
      <DropArea onFiles={send}>
        <PageHeader
          title={t("nights.title")}
          subtitle={t("nights.subtitle")}
          actions={
            <div data-tour="sleep.add" className="flex flex-wrap gap-2">
              <Button variant="outline" disabled={!found} onClick={write}>
                <PencilSimple weight="duotone" aria-hidden="true" />
                {t("night.write")}
              </Button>
              <UploadButton sending={sending} onFiles={send} />
            </div>
          }
        />
        {waiting.length > 0 && (
          <PendingCard screenshots={waiting} onReview={(id) => setOwn({ kind: "review", id })} />
        )}
        {screenshots.isError && !screenshots.data && (
          <LoadFailure error={screenshots.error} onRetry={() => void screenshots.refetch()} />
        )}
        {overview.isError && !found && (
          <LoadFailure error={overview.error} onRetry={() => void overview.refetch()} />
        )}
        {!found && !overview.isError && <Skeleton label={t("loading")} />}
        {found && (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            {found.latest ? (
              <LastNightCard
                night={found.latest}
                today={found.today}
                onOpen={() => found.latest && linked.open(found.latest.id)}
              />
            ) : (
              <NoNights onWrite={write} />
            )}
            <TonightCard />
          </div>
        )}
        {found?.latest && (
          <>
            <WeekCard found={found} onOpen={linked.open} />
            <NightList nights={found.recent} onOpen={linked.open} />
          </>
        )}
      </DropArea>
      {found && (
        <ScreenWindow opened={opened} screenshots={waiting} today={found.today} onClose={close} />
      )}
    </Page>
  );
}
