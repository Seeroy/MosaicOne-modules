import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { MoonStars, PencilSimple } from "@phosphor-icons/react";
import { EmptyNote } from "../common/EmptyNote.tsx";

export function NoNights({ onWrite }: { onWrite: () => void }) {
  const t = useT();
  return (
    <EmptyNote
      icon={MoonStars}
      title={t("empty.title")}
      text={t("empty.text")}
      action={
        <Button variant="outline" onClick={onWrite}>
          <PencilSimple weight="duotone" aria-hidden="true" />
          {t("night.write")}
        </Button>
      }
    />
  );
}
