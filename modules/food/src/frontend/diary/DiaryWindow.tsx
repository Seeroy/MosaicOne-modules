import { useLastOpened, useT } from "@mosaic/sdk/frontend";
import type { PhotoView } from "../../shared/contract.ts";
import type { MealKind } from "../../shared/kinds.ts";
import { BarcodeField } from "../add/BarcodeField.tsx";
import { PanelDialog } from "../common/PanelDialog.tsx";
import type { Chosen } from "../editor/found-item.ts";
import { MealDialog } from "../editor/MealDialog.tsx";
import { MealWindow } from "../editor/MealWindow.tsx";
import { PhotoDialog } from "../photo/PhotoDialog.tsx";
import { ReviewDialog } from "../photo/ReviewDialog.tsx";
import type { Opened } from "./opened.ts";

/** The one window of the diary: a new meal, a saved one, photos to send or a read photo */
export function DiaryWindow({
  opened,
  photos,
  date,
  today,
  kind,
  onChosen,
  onClose,
}: {
  opened: Opened | null;
  photos: readonly PhotoView[];
  date: string;
  today: string;
  /** the meal a new photo is taken for unless changed */
  kind: MealKind;
  /** a food read from a barcode, to start a meal with */
  onChosen: (chosen: Chosen) => void;
  onClose: () => void;
}) {
  const t = useT();
  const shown = useLastOpened(opened);
  // a photo saved or discarded leaves the list while its window is still sliding away
  const reviewed = useLastOpened(
    shown?.value.kind === "review"
      ? (photos.find((photo) => shown.value.kind === "review" && photo.id === shown.value.id) ??
          null)
      : null,
  );
  if (!shown) return null;
  const { value, opening } = shown;
  const common = { open: opened !== null, onClose };
  switch (value.kind) {
    case "new":
      return (
        <MealDialog
          key={opening}
          {...common}
          id={undefined}
          initial={value.initial}
          unknown={value.unknown}
          today={today}
        />
      );
    case "saved":
      return <MealWindow key={opening} {...common} id={value.id} today={today} />;
    case "photo":
      return <PhotoDialog key={opening} {...common} files={value.files} date={date} kind={kind} />;
    case "review":
      return reviewed ? (
        <ReviewDialog key={opening} {...common} photo={reviewed.value} today={today} />
      ) : null;
    case "barcode":
      return (
        <PanelDialog key={opening} {...common} title={t("barcode.title")}>
          <BarcodeField onPick={onChosen} />
        </PanelDialog>
      );
    default:
      return value satisfies never;
  }
}
