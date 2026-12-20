import { Card } from "@mosaic/ui/components/ui/card";
import { CaretRight, type Icon } from "@phosphor-icons/react";

/** a card that leads somewhere: an icon, what it is and a line about it */
export function RowLink({
  icon: IconComponent,
  title,
  note,
  onClick,
}: {
  icon: Icon;
  title: string;
  note?: string | undefined;
  onClick: () => void;
}) {
  return (
    <Card className="p-0">
      <button
        type="button"
        onClick={onClick}
        className="hover:bg-track focus-visible:ring-ring flex w-full items-center gap-3 p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
      >
        <span className="bg-accent-soft text-accent-text rounded-control grid size-10 shrink-0 place-items-center">
          <IconComponent weight="duotone" className="size-5" aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">{title}</span>
          {note && <span className="text-meta truncate text-xs">{note}</span>}
        </span>
        <CaretRight className="text-meta size-4 shrink-0" aria-hidden="true" />
      </button>
    </Card>
  );
}
