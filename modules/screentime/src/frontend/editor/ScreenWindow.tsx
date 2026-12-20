import { useLastOpened } from "@mosaic/sdk/frontend";
import type { ScreenshotView } from "../../shared/contract.ts";
import { DayDialog } from "./DayDialog.tsx";
import { DayWindow } from "./DayWindow.tsx";
import type { Opened } from "./opened.ts";
import { ReviewDialog } from "./ReviewDialog.tsx";
import { emptyForm } from "./report-form.ts";

/** The one window of the overview: a new day, a saved one or a read screenshot */
export function ScreenWindow({
  opened,
  screenshots,
  today,
  onClose,
}: {
  opened: Opened | null;
  screenshots: readonly ScreenshotView[];
  today: string;
  onClose: () => void;
}) {
  const shown = useLastOpened(opened);
  // a screenshot saved or discarded leaves the list while its window is still sliding away
  const reviewed = useLastOpened(
    shown?.value.kind === "review"
      ? (screenshots.find((shot) => shown.value.kind === "review" && shot.id === shown.value.id) ??
          null)
      : null,
  );
  if (!shown) return null;
  const { value, opening } = shown;
  const common = { open: opened !== null, today, onClose };
  switch (value.kind) {
    case "new":
      return <DayDialog key={opening} {...common} saved={false} initial={emptyForm(value.date)} />;
    case "saved":
      return <DayWindow key={opening} {...common} date={value.date} device={value.device} />;
    case "review":
      return reviewed ? <ReviewDialog key={opening} {...common} shot={reviewed.value} /> : null;
    default:
      return value satisfies never;
  }
}
