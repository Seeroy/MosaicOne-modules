import { useT } from "@mosaic/sdk/frontend";
import { Images } from "@phosphor-icons/react";
import type { ScreenshotView } from "../../shared/contract.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { PendingRow } from "./PendingRow.tsx";

/** Screenshots on their way: being read, waiting to be checked, or not read */
export function PendingCard({
  screenshots,
  onReview,
}: {
  screenshots: readonly ScreenshotView[];
  onReview: (id: string) => void;
}) {
  const t = useT();
  return (
    <SectionCard icon={Images} title={t("pending.title")} meta={String(screenshots.length)}>
      <ul className="divide-border flex flex-col divide-y">
        {screenshots.map((shot) => (
          <PendingRow key={shot.id} shot={shot} onReview={() => onReview(shot.id)} />
        ))}
      </ul>
    </SectionCard>
  );
}
