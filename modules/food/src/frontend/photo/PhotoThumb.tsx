import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { X } from "@phosphor-icons/react";

export function PhotoThumb({
  url,
  number,
  onRemove,
}: {
  url: string;
  number: number;
  onRemove: () => void;
}) {
  const t = useT();
  return (
    <li className="relative">
      <img
        src={url}
        alt={t("photo.picture", { n: number })}
        className="rounded-control border-border aspect-square w-full border object-cover"
      />
      <Button
        variant="secondary"
        size="icon-sm"
        className="absolute top-1 right-1"
        aria-label={t("photo.remove", { n: number })}
        onClick={onRemove}
      >
        <X aria-hidden="true" />
      </Button>
    </li>
  );
}
