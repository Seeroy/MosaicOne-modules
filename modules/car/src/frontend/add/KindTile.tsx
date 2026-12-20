import { IconTile, type TileTone } from "@mosaic/ui/components/icon-tile";
import type { Icon } from "@phosphor-icons/react";

export function KindTile({
  icon,
  tone,
  label,
  onClick,
}: {
  icon: Icon;
  tone: TileTone;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-control focus-visible:ring-ring flex min-w-0 cursor-pointer flex-col items-center gap-1.5 py-1 text-center text-xs leading-tight font-medium outline-none transition-transform focus-visible:ring-2 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100"
    >
      <IconTile icon={icon} tone={tone} size="lg" />
      <span className="max-w-full break-words">{label}</span>
    </button>
  );
}
