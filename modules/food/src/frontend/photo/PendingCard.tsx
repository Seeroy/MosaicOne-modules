import { useT } from "@mosaic/sdk/frontend";
import { Images } from "@phosphor-icons/react";
import type { PhotoView } from "../../shared/contract.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { PendingRow } from "./PendingRow.tsx";

export function PendingCard({
  photos,
  onReview,
}: {
  photos: readonly PhotoView[];
  onReview: (id: string) => void;
}) {
  const t = useT();
  return (
    <SectionCard icon={Images} title={t("pending.title")}>
      <ul className="divide-border divide-y">
        {photos.map((photo) => (
          <PendingRow key={photo.id} photo={photo} onReview={() => onReview(photo.id)} />
        ))}
      </ul>
    </SectionCard>
  );
}
