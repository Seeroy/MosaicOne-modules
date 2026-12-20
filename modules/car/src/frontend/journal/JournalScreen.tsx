import { type ScreenProps, useLinkedItem, useT } from "@mosaic/sdk/frontend";
import { AddSheet } from "../add/AddSheet.tsx";
import { CarFrame } from "../common/CarFrame.tsx";
import { ReportButton } from "../common/ReportButton.tsx";
import { AddFromAddress } from "./AddFromAddress.tsx";
import { Journal } from "./Journal.tsx";
import { RecordWindow } from "./RecordWindow.tsx";

/** The screen at `/m/car/journal`: the history of a car */
export function JournalScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const linked = useLinkedItem("/m/car/records", params?.["id"]);
  const adding = params?.["type"];
  return (
    <>
      <CarFrame
        title={t("journal.title")}
        subtitle={t("journal.subtitle")}
        actions={(car) => (
          <>
            <ReportButton car={car.id} kind="csv" compact />
            {!car.archived && <AddSheet car={car} />}
          </>
        )}
      >
        {(car) => (
          <>
            <Journal key={car.id} car={car.id} onOpen={linked.open} />
            {adding && !car.archived && <AddFromAddress type={adding} car={car.id} />}
          </>
        )}
      </CarFrame>
      <RecordWindow id={linked.id} onClose={linked.close} />
    </>
  );
}
