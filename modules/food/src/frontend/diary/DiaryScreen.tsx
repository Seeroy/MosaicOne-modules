import { type ScreenProps, useLinkedItem, useLocale, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { Barcode, Camera, PencilSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { kindAt } from "../../domain/meal-kind.ts";
import type { MealFields } from "../../shared/input.ts";
import type { MealKind } from "../../shared/kinds.ts";
import { useDay, usePhotos } from "../api/use-food.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { DAY_ORDER } from "../common/meal-icons.ts";
import { Skeleton } from "../common/Skeleton.tsx";
import { itemOf } from "../editor/found-item.ts";
import { mealForm } from "../editor/meal-form.ts";
import { PendingCard } from "../photo/PendingCard.tsx";
import { AdviceCard } from "./AdviceCard.tsx";
import { DayCard } from "./DayCard.tsx";
import { DayNav } from "./DayNav.tsx";
import { DiaryWindow } from "./DiaryWindow.tsx";
import { DropArea } from "./DropArea.tsx";
import { MealSection } from "./MealSection.tsx";
import { nowTime } from "./now-time.ts";
import type { Opened } from "./opened.ts";
import { QuickEntry } from "./QuickEntry.tsx";

/** The screen at `/m/food`; `/m/food/<id>` opens that meal */
export function DiaryScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const locale = useLocale();
  const [date, setDate] = useState<string | null>(null);
  const day = useDay(date);
  const photos = usePhotos();
  const linked = useLinkedItem("/m/food", params?.["id"]);
  const [own, setOwn] = useState<Opened | null>(null);
  const found = day.data;
  const waiting = photos.data?.photos ?? [];
  const opened: Opened | null = linked.id ? { kind: "saved", id: linked.id } : own;
  const shown = found?.date ?? "";
  const isToday = found !== undefined && found.date === found.today;
  const kind = isToday ? kindAt(nowTime()) : "lunch";

  const fresh = (meal: MealKind, read?: MealFields, unknown: readonly string[] = []): void => {
    const empty = {
      date: shown,
      time: isToday && meal === kind ? nowTime() : null,
      kind: meal,
      note: "",
      items: [],
    };
    setOwn({ kind: "new", initial: mealForm(read ?? empty, locale), unknown });
  };
  const close = (): void => {
    setOwn(null);
    linked.close();
  };
  const sendPhotos = (files: readonly File[]): void => setOwn({ kind: "photo", files });

  return (
    <Page>
      <DropArea onFiles={sendPhotos}>
        <PageHeader
          title={t("diary.title")}
          subtitle={t("diary.subtitle")}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" disabled={!found} onClick={() => fresh(kind)}>
                <PencilSimple weight="duotone" aria-hidden="true" />
                {t("diary.write")}
              </Button>
              <Button
                variant="outline"
                disabled={!found}
                onClick={() => setOwn({ kind: "barcode" })}
              >
                <Barcode weight="duotone" aria-hidden="true" />
                {t("barcode.title")}
              </Button>
              <Button variant="primary" disabled={!found} onClick={() => sendPhotos([])}>
                <Camera weight="duotone" aria-hidden="true" />
                {t("diary.photo")}
              </Button>
            </div>
          }
        />
        {found && <DayNav date={found.date} today={found.today} onChange={setDate} />}
        {found && (
          <QuickEntry
            date={found.date}
            onRead={(meal, unknown) => fresh(meal?.kind ?? kind, meal ?? undefined, unknown)}
          />
        )}
        {waiting.length > 0 && (
          <PendingCard photos={waiting} onReview={(id) => setOwn({ kind: "review", id })} />
        )}
        {photos.isError && !photos.data && (
          <LoadFailure error={photos.error} onRetry={() => void photos.refetch()} />
        )}
        {day.isError && !found && (
          <LoadFailure error={day.error} onRetry={() => void day.refetch()} />
        )}
        {!found && !day.isError && <Skeleton label={t("loading")} />}
        {found && (
          <>
            <div
              className={
                isToday ? "grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : ""
              }
            >
              <DayCard day={found} />
              {isToday && <AdviceCard day={found} />}
            </div>
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {DAY_ORDER.map((meal) => (
                <MealSection
                  key={meal}
                  kind={meal}
                  date={found.date}
                  meals={found.meals.filter((item) => item.kind === meal)}
                  onAdd={() => fresh(meal)}
                  onOpen={linked.open}
                />
              ))}
            </div>
          </>
        )}
      </DropArea>
      {found && (
        <DiaryWindow
          opened={opened}
          photos={waiting}
          date={found.date}
          today={found.today}
          kind={kind}
          onChosen={(chosen) =>
            fresh(kind, { date: shown, time: null, kind, note: "", items: [itemOf(chosen)] })
          }
          onClose={close}
        />
      )}
    </Page>
  );
}
