import { IconTile } from "@mosaic/ui/components/icon-tile";
import type { Icon } from "@phosphor-icons/react";

/** one way to tell the assistant about a record: a tile that opens the chat with it */
export function ChatStart({
  icon,
  label,
  onClick,
}: {
  icon: Icon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="bg-accent-soft rounded-card focus-visible:ring-ring flex min-w-0 cursor-pointer flex-col items-center gap-2 px-2 py-3.5 text-center outline-none transition-transform focus-visible:ring-2 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100"
    >
      <IconTile icon={icon} size="lg" />
      <span className="max-w-full text-[13px] leading-tight font-semibold break-words">
        {label}
      </span>
    </button>
  );
}
