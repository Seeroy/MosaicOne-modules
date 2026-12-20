import { useLastOpened } from "@mosaic/sdk/frontend";
import type { ScreenshotView } from "../../shared/contract.ts";
import { NightDialog } from "./NightDialog.tsx";
import { NightWindow } from "./NightWindow.tsx";
import { emptyForm } from "./night-form.ts";
import type { Opened } from "./opened.ts";
import { ReviewDialog } from "./ReviewDialog.tsx";

/** The one window of the screen: a new night, a saved one or a read screenshot */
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
      return <NightDialog key={opening} {...common} id={undefined} initial={emptyForm(today)} />;
    case "saved":
      return <NightWindow key={opening} {...common} id={value.id} />;
    case "review":
      return reviewed ? <ReviewDialog key={opening} {...common} shot={reviewed.value} /> : null;
    default:
      return value satisfies never;
  }
}
