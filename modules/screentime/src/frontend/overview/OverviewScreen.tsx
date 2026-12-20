import { type ScreenProps, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { PencilSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { useOverview, useScreenshots } from "../api/use-figures.ts";
import { useUpload } from "../api/use-upload.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import type { Opened } from "../editor/opened.ts";
import { ScreenWindow } from "../editor/ScreenWindow.tsx";
import { DropArea } from "./DropArea.tsx";
import { NoFigures } from "./NoFigures.tsx";
import { PendingCard } from "./PendingCard.tsx";
import { PeriodBar } from "./PeriodBar.tsx";
import { PeriodContent } from "./PeriodContent.tsx";
import { UploadButton } from "./UploadButton.tsx";
import { useView } from "./use-view.ts";

/** The screen at `/m/screentime`; `/m/screentime/<date>` shows that day */
export function OverviewScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const [today, setToday] = useState<string>();
  const view = useView(params, today);
  const overview = useOverview(view.period, view.date);
  const screenshots = useScreenshots();
  const { upload, sending } = useUpload();
  const [opened, setOpened] = useState<Opened | null>(null);
  const found = overview.data;
  if (found && found.today !== today) setToday(found.today);
  const date = view.date ?? found?.date;
  const waiting = screenshots.data?.screenshots ?? [];
  // a picture that shows no date is taken to be of the day on screen
  const send = (files: readonly File[]): void =>
    void upload(files, view.period === "day" ? view.date : undefined);
  const write = (): void => {
    if (found) setOpened({ kind: "new", date: view.period === "day" ? found.date : found.today });
  };

  return (
    <Page>
      <DropArea onFiles={send}>
        <PageHeader
          title={t("overview.title")}
          subtitle={t("overview.subtitle")}
          actions={
            <div data-tour="screentime.add" className="flex flex-wrap gap-2">
              <Button variant="outline" disabled={!found} onClick={write}>
                <PencilSimple weight="duotone" aria-hidden="true" />
                {t("day.write")}
              </Button>
              <UploadButton sending={sending} onFiles={send} />
            </div>
          }
        />
        {waiting.length > 0 && (
          <PendingCard screenshots={waiting} onReview={(id) => setOpened({ kind: "review", id })} />
        )}
        {screenshots.isError && !screenshots.data && (
          <LoadFailure error={screenshots.error} onRetry={() => void screenshots.refetch()} />
        )}
        {overview.isError && !found && (
          <LoadFailure error={overview.error} onRetry={() => void overview.refetch()} />
        )}
        {!found && !overview.isError && <Skeleton label={t("loading")} />}
        {found && found.latest === null && <NoFigures onWrite={write} />}
        {found && found.latest !== null && date && (
          <>
            <PeriodBar
              period={view.period}
              date={date}
              today={found.today}
              onPeriod={view.setPeriod}
              onDate={view.setDate}
            />
            <PeriodContent
              found={found}
              onDay={view.openDay}
              onJump={view.setDate}
              onOpen={(device) => setOpened({ kind: "saved", date: found.date, device })}
            />
          </>
        )}
      </DropArea>
      {found && (
        <ScreenWindow
          opened={opened}
          screenshots={waiting}
          today={found.today}
          onClose={() => setOpened(null)}
        />
      )}
    </Page>
  );
}
