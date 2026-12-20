import { IconTile, type TileTone } from "@mosaic/ui/components/icon-tile";
import { Card } from "@mosaic/ui/components/ui/card";
import { ArrowUpRight, type Icon } from "@phosphor-icons/react";

export function HubTile({
  icon,
  tone,
  label,
  value,
  onClick,
}: {
  icon: Icon;
  tone: TileTone;
  label: string;
  value: string;
  onClick: () => void;
}) {
  return (
    <Card className="min-w-0 p-0">
      <button
        type="button"
        onClick={onClick}
        className="hover:bg-track focus-visible:ring-ring flex h-full cursor-pointer flex-col items-start gap-1 p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
      >
        <span className="mb-2 flex w-full items-start justify-between">
          <IconTile icon={icon} tone={tone} />
          <ArrowUpRight className="text-meta size-4" aria-hidden="true" />
        </span>
        <span className="text-[15px] font-semibold">{label}</span>
        <span className="text-muted-foreground text-[13px]">{value}</span>
      </button>
    </Card>
  );
}
