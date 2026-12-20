import { CaretRight } from "@phosphor-icons/react";

/** the way from a section of a screen to all of it */
export function SectionLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-muted-foreground hover:text-foreground rounded-control focus-visible:ring-ring -mr-1 inline-flex min-h-8 cursor-pointer items-center gap-0.5 px-1 text-sm font-medium outline-none focus-visible:ring-2"
    >
      {label}
      <CaretRight className="size-3.5" aria-hidden="true" />
    </button>
  );
}
